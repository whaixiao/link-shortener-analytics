import asyncio
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from mongomock_motor import AsyncMongoMockClient

from app import database
from app.main import app
from app.utils import parse_user_agent, referrer_domain

IPHONE_SAFARI = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 "
    "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
)
WINDOWS_EDGE = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0"
)


@pytest.fixture
def client(monkeypatch):
    # tz_aware igual que el cliente real de producción (ver app/database.py)
    db = AsyncMongoMockClient(tz_aware=True)["test"]
    asyncio.run(db.urls.create_index("short_code", unique=True))
    monkeypatch.setattr(database, "db", db)
    # Sin "with": no se ejecuta el lifespan, que conectaría a un MongoDB real
    return TestClient(app)


def shorten(client, url="https://example.com/una/ruta", **extra):
    return client.post("/api/shorten", json={"original_url": url, **extra})


def test_shorten_generates_code(client):
    res = shorten(client)
    assert res.status_code == 201
    body = res.json()
    assert len(body["short_code"]) == 6
    assert body["short_url"].endswith("/" + body["short_code"])


def test_shorten_rejects_invalid_url(client):
    assert shorten(client, url="no-es-una-url").status_code == 422


def test_custom_alias(client):
    assert shorten(client, custom_code="mi-enlace").json()["short_code"] == "mi-enlace"
    assert shorten(client, custom_code="mi-enlace").status_code == 409
    assert shorten(client, custom_code="docs").status_code == 422
    assert shorten(client, custom_code="a b").status_code == 422


def test_redirect_logs_click_and_analytics(client):
    code = shorten(client, url="https://example.com/").json()["short_code"]

    res = client.get(f"/{code}", headers={"user-agent": IPHONE_SAFARI, "referer": "https://twitter.com/post"},
                     follow_redirects=False)
    assert res.status_code == 302
    assert res.headers["location"] == "https://example.com/"
    client.get(f"/{code}", headers={"user-agent": WINDOWS_EDGE}, follow_redirects=False)

    data = client.get(f"/api/analytics/{code}").json()
    assert data["total_clicks"] == 2
    assert data["original_url"] == "https://example.com/"
    assert sum(day["clicks"] for day in data["timeline"]) == 2
    assert {d["name"] for d in data["devices"]} == {"Móvil", "Escritorio"}
    assert {b["name"] for b in data["browsers"]} == {"Safari", "Edge"}
    assert {r["name"] for r in data["referrers"]} == {"twitter.com", "Directo"}


def test_unknown_code_returns_404(client):
    assert client.get("/noexiste", follow_redirects=False).status_code == 404
    assert client.get("/api/analytics/noexiste").status_code == 404


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


@pytest.mark.parametrize(
    ("ua", "expected"),
    [
        (IPHONE_SAFARI, ("Móvil", "Safari")),
        (WINDOWS_EDGE, ("Escritorio", "Edge")),
        ("Googlebot/2.1", ("Bot", "Otro")),
        ("", ("Escritorio", "Otro")),
    ],
)
def test_parse_user_agent(ua, expected):
    assert parse_user_agent(ua) == expected


def test_referrer_domain():
    assert referrer_domain(None) == "Directo"
    assert referrer_domain("https://www.google.com/search?q=x") == "www.google.com"


def test_created_at_lleva_zona_horaria(client):
    code = shorten(client).json()["short_code"]
    created_at = client.get(f"/api/analytics/{code}").json()["created_at"]
    # Sin zona horaria el navegador lo interpretaría en hora local y podría mostrar otro día
    assert datetime.fromisoformat(created_at.replace("Z", "+00:00")).utcoffset() is not None


def test_cliente_mongo_devuelve_fechas_con_zona_horaria():
    assert database.client.codec_options.tz_aware is True
