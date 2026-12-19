import secrets
import string
from urllib.parse import urlparse

ALPHABET = string.ascii_letters + string.digits


def generate_short_code(length: int = 6) -> str:
    """Genera un código alfanumérico aleatorio no predecible."""
    return "".join(secrets.choice(ALPHABET) for _ in range(length))


def parse_user_agent(user_agent: str) -> tuple[str, str]:
    """Devuelve (dispositivo, navegador) a partir de un User-Agent.

    shortcut: detección por palabras clave, suficiente para analíticas agregadas;
    usar una librería como `user-agents` si se necesita precisión por versión/SO.
    """
    ua = user_agent.lower()

    if any(k in ua for k in ("bot", "crawler", "spider", "preview")):
        device = "Bot"
    elif "ipad" in ua or "tablet" in ua:
        device = "Tablet"
    elif any(k in ua for k in ("mobi", "android", "iphone")):
        device = "Móvil"
    else:
        device = "Escritorio"

    # El orden importa: Edge y Opera también incluyen "chrome" en su User-Agent
    for keyword, name in (
        ("edg", "Edge"),
        ("opr", "Opera"),
        ("opera", "Opera"),
        ("firefox", "Firefox"),
        ("chrome", "Chrome"),
        ("safari", "Safari"),
    ):
        if keyword in ua:
            return device, name
    return device, "Otro"


def referrer_domain(referer: str | None) -> str:
    """Extrae el dominio de la cabecera Referer o 'Directo' si no hay."""
    if not referer:
        return "Directo"
    return urlparse(referer).netloc or "Directo"
