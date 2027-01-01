from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import AdminSession, AdminUser

SCRYPT_N = 2**14
SCRYPT_R = 8
SCRYPT_P = 1


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P, dklen=32)
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${salt.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, n_s, r_s, p_s, salt_hex, hash_hex = stored_hash.split("$")
        if scheme != "scrypt":
            return False
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
        dk = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_s),
            r=int(r_s),
            p=int(p_s),
            dklen=len(expected),
        )
        return hmac.compare_digest(dk, expected)
    except Exception:
        return False


def hash_session_token(raw_token: str) -> str:
    return hashlib.sha256((settings.secret_key + ":" + raw_token).encode("utf-8")).hexdigest()


def create_session(db: Session, admin: AdminUser) -> tuple[str, datetime]:
    now = datetime.now(timezone.utc)
    # Opportunistic cleanup of expired sessions
    db.execute(delete(AdminSession).where(AdminSession.expires_at < now))

    raw_token = secrets.token_urlsafe(32)
    expires_at = now + timedelta(hours=settings.session_ttl_hours)
    sess = AdminSession(token_hash=hash_session_token(raw_token), admin_id=admin.id, expires_at=expires_at)
    db.add(sess)
    db.commit()
    return raw_token, expires_at


def revoke_session(db: Session, raw_token: str | None) -> None:
    if not raw_token:
        return
    token_hash = hash_session_token(raw_token)
    db.execute(delete(AdminSession).where(AdminSession.token_hash == token_hash))
    db.commit()


def get_current_admin(request: Request, db: Session = Depends(get_db)) -> AdminUser:
    raw_token = request.cookies.get(settings.cookie_name)
    if not raw_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")

    token_hash = hash_session_token(raw_token)
    now = datetime.now(timezone.utc)
    sess = db.scalar(select(AdminSession).where(AdminSession.token_hash == token_hash))
    if not sess:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired or invalid.")

    expires_at = sess.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < now:
        db.delete(sess)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired.")

    admin = db.get(AdminUser, sess.admin_id)
    if not admin:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Admin account not found.")
    return admin


# Simple per-IP sliding-window rate limiter for login attempts
_login_failures: dict[str, deque[float]] = defaultdict(deque)
MAX_FAILURES = 10
WINDOW_SECONDS = 300


def check_login_rate_limit(client_ip: str) -> None:
    now = time.monotonic()
    q = _login_failures[client_ip]
    while q and now - q[0] > WINDOW_SECONDS:
        q.popleft()
    if len(q) >= MAX_FAILURES:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please try again in a few minutes.",
        )


def record_login_failure(client_ip: str) -> None:
    _login_failures[client_ip].append(time.monotonic())


def clear_login_failures(client_ip: str) -> None:
    _login_failures.pop(client_ip, None)


def detect_image_type(data: bytes) -> tuple[str, str] | None:
    """Inspect magic bytes instead of trusting client-supplied MIME types."""
    if len(data) >= 3 and data[:3] == b"\xff\xd8\xff":
        return ("image/jpeg", ".jpg")
    if len(data) >= 8 and data[:8] == b"\x89PNG\r\n\x1a\n":
        return ("image/png", ".png")
    if len(data) >= 6 and data[:6] in (b"GIF87a", b"GIF89a"):
        return ("image/gif", ".gif")
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ("image/webp", ".webp")
    return None


SAFE_URL_RE = re.compile(r"^(https?://|/)", re.IGNORECASE)


def sanitize_url(url: str) -> str:
    value = (url or "").strip()
    if not value:
        return ""
    if not SAFE_URL_RE.match(value):
        raise ValueError("URL must start with https://, http://, or /")
    return value


def sanitize_digits(phone: str) -> str:
    return re.sub(r"\D", "", phone or "")


def slugify(value: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", (value or "").lower()).strip("-")
    return s or f"item-{secrets.token_hex(3)}"


def build_whatsapp_url(number: str, message: str) -> str:
    digits = sanitize_digits(number)
    if not digits:
        return ""
    return f"https://wa.me/{digits}?text={quote(message)}"
