import logging

from motor.motor_asyncio import AsyncIOMotorClient

from app.config import settings

logger = logging.getLogger(__name__)

client = AsyncIOMotorClient(settings.MONGO_URI)
db = client[settings.DATABASE_NAME]


async def init_db() -> None:
    """Comprueba la conexión y crea los índices necesarios."""
    try:
        await client.admin.command("ping")
        # El índice único garantiza que no haya códigos duplicados, incluso con peticiones concurrentes
        await db.urls.create_index("short_code", unique=True)
        await db.clicks.create_index([("short_code", 1), ("timestamp", 1)])
        logger.info("Conexión exitosa a MongoDB")
    except Exception:
        logger.exception("Error al conectar a MongoDB")
