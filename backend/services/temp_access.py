import hashlib
import hmac
import re
from datetime import date, datetime, timedelta, timezone

from config import settings
from models.temp_access import TempAccess

OTP_MINUTES = 30  # time to log in after the admin creates the OTP
SESSION_MINUTES = 30  # time allowed after logging in
MAX_ATTEMPTS = 5


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def india_today() -> date:
    return (utcnow() + timedelta(hours=5, minutes=30)).date()


def normalize_phone(phone: str) -> str:
    digits = re.sub(r"\D", "", phone).lstrip("0")
    return digits[2:] if len(digits) == 12 and digits.startswith("91") else digits


def hash_otp(phone: str, otp: str) -> str:
    return hmac.new(settings.secret_key.encode(), f"{phone}:{otp}".encode(), hashlib.sha256).hexdigest()


def session_end(row: TempAccess) -> datetime | None:
    return row.login_at + timedelta(minutes=SESSION_MINUTES) if row.login_at else None


def is_active(row: TempAccess) -> bool:
    return bool(not row.revoked and row.login_at and utcnow() < session_end(row))
