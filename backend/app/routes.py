from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from fastapi.responses import RedirectResponse
from pymongo.errors import DuplicateKeyError

from app import database
from app.models import AnalyticsResponse, URLCreate, URLResponse
from app.utils import generate_short_code, parse_user_agent, referrer_domain

router = APIRouter()

# Rutas que no pueden usarse como alias porque chocan con la propia API
RESERVED_CODES = {"api", "docs", "redoc", "openapi.json", "health"}
MAX_CODE_ATTEMPTS = 5


async def log_click_event(short_code: str, user_agent: str, referer: str | None):
    """Registra el clic en segundo plano para no retrasar la redirección.

    No se guarda la IP del visitante: solo datos agregables y no personales.
    """
    device, browser = parse_user_agent(user_agent)
    await database.db.clicks.insert_one(
        {
            "short_code": short_code,
            "timestamp": datetime.now(timezone.utc),
            "device": device,
            "browser": browser,
            "referrer": referrer_domain(referer),
        }
    )


@router.post("/api/shorten", response_model=URLResponse, status_code=201)
async def create_short_url(payload: URLCreate, request: Request):
    custom = payload.custom_code
    if custom and custom.lower() in RESERVED_CODES:
        raise HTTPException(status_code=422, detail="Ese alias está reservado")

    for _ in range(MAX_CODE_ATTEMPTS):
        short_code = custom or generate_short_code()
        try:
            await database.db.urls.insert_one(
                {
                    "original_url": str(payload.original_url),
                    "short_code": short_code,
                    "created_at": datetime.now(timezone.utc),
                }
            )
            break
        except DuplicateKeyError:
            if custom:
                raise HTTPException(status_code=409, detail="Ese alias ya está en uso")
    else:
        raise HTTPException(status_code=500, detail="No se pudo generar un código único")

    return URLResponse(
        original_url=str(payload.original_url),
        short_code=short_code,
        short_url=f"{request.base_url}{short_code}",
    )


@router.get("/api/analytics/{short_code}", response_model=AnalyticsResponse)
async def get_analytics(short_code: str):
    url_data = await database.db.urls.find_one({"short_code": short_code})
    if not url_data:
        raise HTTPException(status_code=404, detail="Código de enlace no encontrado")

    clicks = database.db.clicks
    total_clicks = await clicks.count_documents({"short_code": short_code})

    # Agrupa los clics por día (YYYY-MM-DD, UTC)
    timeline = await clicks.aggregate(
        [
            {"$match": {"short_code": short_code}},
            {"$group": {"_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}}, "clicks": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ]
    ).to_list(length=None)

    async def breakdown(field: str, limit: int = 5) -> list[dict]:
        rows = await clicks.aggregate(
            [
                {"$match": {"short_code": short_code}},
                {"$group": {"_id": f"${field}", "count": {"$sum": 1}}},
                {"$sort": {"count": -1, "_id": 1}},
                {"$limit": limit},
            ]
        ).to_list(length=None)
        # Los clics antiguos no tienen estos campos
        return [{"name": r["_id"] or "Desconocido", "count": r["count"]} for r in rows]

    return AnalyticsResponse(
        short_code=short_code,
        original_url=url_data["original_url"],
        created_at=url_data["created_at"],
        total_clicks=total_clicks,
        timeline=[{"date": t["_id"], "clicks": t["clicks"]} for t in timeline],
        devices=await breakdown("device"),
        browsers=await breakdown("browser"),
        referrers=await breakdown("referrer"),
    )


@router.get("/{short_code}")
async def redirect_to_original(short_code: str, request: Request, background_tasks: BackgroundTasks):
    url_data = await database.db.urls.find_one({"short_code": short_code})
    if not url_data:
        raise HTTPException(status_code=404, detail="Código de enlace no encontrado")

    background_tasks.add_task(
        log_click_event,
        short_code,
        request.headers.get("user-agent", ""),
        request.headers.get("referer"),
    )
    # 302: el navegador no cachea la redirección, así cada visita queda registrada
    return RedirectResponse(url=url_data["original_url"], status_code=302)
