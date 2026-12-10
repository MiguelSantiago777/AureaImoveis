import os
import secrets
from pathlib import Path

DATA_DIR = Path(os.getenv("DATA_DIR", "/data"))
MEDIA_DIR = DATA_DIR / "media"
DB_PATH = DATA_DIR / "aurea.db"
STATIC_DIR = Path(os.getenv("STATIC_DIR", "/app/static"))

SITE_URL = os.getenv("SITE_URL", "http://localhost:8080").rstrip("/")

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@aurea.local")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")

# Persist a random secret in the data volume if none was configured,
# so sessions survive restarts without shipping a hard-coded key.
def _load_secret() -> str:
    env = os.getenv("SECRET_KEY")
    if env:
        return env
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    f = DATA_DIR / ".secret_key"
    if not f.exists():
        f.write_text(secrets.token_urlsafe(48))
    return f.read_text().strip()

SECRET_KEY = _load_secret()
SESSION_HOURS = int(os.getenv("SESSION_HOURS", "12"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"

# Optional e-mail notification for new leads
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", SMTP_USER)
LEADS_NOTIFY_TO = os.getenv("LEADS_NOTIFY_TO", "")

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "25"))
MAX_VIDEO_MB = int(os.getenv("MAX_VIDEO_MB", "60"))

IMAGE_WIDTHS = (480, 960, 1600)

# Order rule from the brief: sala, varanda right after, then the rest.
ROOM_ORDER = [
    "sala", "varanda", "corredor", "jantar", "cozinha", "area_servico",
    "quarto", "suite", "banheiro", "lazer", "fachada", "outros",
]
ROOM_LABELS = {
    "sala": "Sala", "varanda": "Varanda", "corredor": "Corredor", "jantar": "Sala de jantar",
    "cozinha": "Cozinha", "area_servico": "Área de serviço", "quarto": "Quarto",
    "suite": "Suíte", "banheiro": "Banheiro", "lazer": "Lazer", "fachada": "Fachada",
    "outros": "Outros",
}

NEIGHBORHOODS = ["Barra Olímpica", "Barra da Tijuca", "Recreio", "Jacarepaguá"]
