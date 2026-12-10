import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Cookie, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from .config import SECRET_KEY, SESSION_HOURS
from .db import User, get_db

COOKIE_NAME = "aurea_session"
_ITER = 240_000


def hash_password(pw: str) -> str:
    salt = secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt), _ITER).hex()
    return f"pbkdf2${_ITER}${salt}${h}"


def verify_password(pw: str, stored: str) -> bool:
    try:
        _, it, salt, h = stored.split("$")
        calc = hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt), int(it)).hex()
        return hmac.compare_digest(calc, h)
    except Exception:
        return False


def make_token(user: User) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=SESSION_HOURS)
    return jwt.encode({"sub": str(user.id), "exp": exp}, SECRET_KEY, algorithm="HS256")


def current_user(aurea_session: str | None = Cookie(default=None), db: Session = Depends(get_db)) -> User:
    if not aurea_session:
        raise HTTPException(401, "Não autenticado")
    try:
        payload = jwt.decode(aurea_session, SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Sessão expirada")
    user = db.get(User, int(payload["sub"]))
    if not user:
        raise HTTPException(401, "Não autenticado")
    return user


# --- very small in-memory rate limiter (per IP) ---
_hits: dict[str, deque] = defaultdict(deque)


def rate_limit(request: Request, bucket: str, limit: int, window_s: int):
    ip = request.headers.get("x-forwarded-for", request.client.host if request.client else "?").split(",")[0]
    key = f"{bucket}:{ip}"
    q = _hits[key]
    now = time.monotonic()
    while q and now - q[0] > window_s:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(429, "Muitas tentativas. Aguarde alguns minutos.")
    q.append(now)
