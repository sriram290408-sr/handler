import hmac
import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from jose import jwt
from sqlalchemy import func
from sqlalchemy.orm import Session

from pydantic import BaseModel, EmailStr, Field

from core.security import create_access_token, hash_password, hash_secret, password_version, verify_password
from core.dependencies import bearer_scheme, get_current_user
from database import get_db
from models.admin_auth import AdminInvite, PasswordReset
from models.temp_access import TempAccess
from models.user import User
from schemas.user import LoginRequest, TokenResponse
from services.email import is_configured, send_email
from services.temp_access import MAX_ATTEMPTS, SESSION_MINUTES, hash_otp, normalize_phone, utcnow

router = APIRouter(prefix="/auth", tags=["Auth"])

RESET_MINUTES = 10
RESETS_PER_HOUR = 5


def find_user(db: Session, email: str) -> User | None:
    return db.query(User).filter(func.lower(User.email) == email.lower()).first()


def session_for(user: User, reset: bool = False) -> dict:
    extra = {"pv": password_version(user.hashed_password)}
    if reset:
        extra["reset"] = True
    return {
        "access_token": create_access_token(subject=user.email, extra=extra),
        "token_type": "bearer",
        "username": user.username,
        "email": user.email,
    }


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    try:
        user = find_user(db, payload.email)

        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        if not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        return session_for(user)

    except HTTPException:
        raise

    except Exception as e:
        print("LOGIN ERROR:", str(e))
        raise HTTPException(
            status_code=500,
            detail="Internal Server Error"
        )


class TempLogin(BaseModel):
    phone: str = Field(max_length=20)
    otp: str = Field(max_length=10)


@router.post("/temp-login")
def temp_login(payload: TempLogin, db: Session = Depends(get_db)):
    wrong = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Wrong or expired OTP. Ask the admin for a new one.",
    )
    phone = normalize_phone(payload.phone)
    row = (
        db.query(TempAccess)
        .filter(TempAccess.phone == phone, TempAccess.revoked.is_(False))
        .order_by(TempAccess.id.desc())
        .first()
    )
    now = utcnow()
    if row is None or row.login_at or now >= row.otp_expires_at:
        raise wrong

    # Count the attempt before checking it, so parallel guesses cannot pass the limit
    counted = (
        db.query(TempAccess)
        .filter(TempAccess.id == row.id, TempAccess.attempts < MAX_ATTEMPTS)
        .update({"attempts": TempAccess.attempts + 1}, synchronize_session=False)
    )
    db.commit()
    if not counted or hash_otp(phone, payload.otp.strip()) != row.otp_hash:
        raise wrong

    # An OTP works once
    used = (
        db.query(TempAccess)
        .filter(TempAccess.id == row.id, TempAccess.login_at.is_(None))
        .update({"login_at": now}, synchronize_session=False)
    )
    db.commit()
    if not used:
        raise wrong

    return {
        "access_token": create_access_token(subject=f"temp:{row.id}", minutes=SESSION_MINUTES),
        "username": row.name or phone,
        "expires_in": SESSION_MINUTES * 60,
    }


class NewPassword(BaseModel):
    # bcrypt ignores anything past 72 bytes
    password: str = Field(min_length=8, max_length=72)


class ForgotBody(BaseModel):
    email: EmailStr


class ResetCode(BaseModel):
    email: EmailStr
    code: str = Field(max_length=10)


class AcceptInvite(NewPassword):
    token: str = Field(max_length=100)


@router.post("/forgot-password")
def forgot_password(payload: ForgotBody, db: Session = Depends(get_db)):
    if not is_configured():
        raise HTTPException(status_code=503, detail="Email is not set up yet. Ask another admin for help.")
    # The answer is the same whether or not the account exists
    answer = {"message": "If that email has an admin account, a code has been sent to it."}

    user = find_user(db, payload.email)
    if user is None or not user.is_active:
        return answer

    now = utcnow()
    row = db.get(PasswordReset, user.id)
    if row and now - row.sent_at < timedelta(seconds=60):
        return answer
    if row is None:
        row = PasswordReset(user_id=user.id, window_start=now, window_count=0)
        db.add(row)
    elif now - row.window_start >= timedelta(hours=1):
        row.window_start, row.window_count = now, 0
    if row.window_count >= RESETS_PER_HOUR:
        return answer

    code = f"{secrets.randbelow(10**6):06d}"
    row.code_hash = hash_secret(f"{user.id}:{code}")
    row.expires_at = now + timedelta(minutes=RESET_MINUTES)
    row.attempts = 0
    row.sent_at = now
    row.window_count += 1
    db.commit()

    try:
        send_email(
            user.email,
            "Your Handler login code",
            f"Your login code is {code}. It works once, for {RESET_MINUTES} minutes.\n\n"
            "If you did not ask for it, you can ignore this email.",
        )
    except Exception as e:
        print("EMAIL ERROR:", str(e))
        raise HTTPException(status_code=502, detail="Could not send the email. Try again later.")
    return answer


@router.post("/verify-reset-code")
def verify_reset_code(payload: ResetCode, db: Session = Depends(get_db)):
    wrong = HTTPException(status_code=401, detail="Wrong or expired code")
    user = find_user(db, payload.email)
    if user is None or not user.is_active:
        raise wrong

    # Count the attempt before checking it, so parallel guesses cannot pass the limit
    counted = (
        db.query(PasswordReset)
        .filter(PasswordReset.user_id == user.id, PasswordReset.attempts < MAX_ATTEMPTS, PasswordReset.expires_at > utcnow())
        .update({"attempts": PasswordReset.attempts + 1}, synchronize_session=False)
    )
    db.commit()
    if not counted:
        raise wrong

    row = db.get(PasswordReset, user.id)
    if not hmac.compare_digest(row.code_hash, hash_secret(f"{user.id}:{payload.code.strip()}")):
        raise wrong

    row.expires_at = utcnow()  # a code works once; the row stays for the hourly limit
    db.commit()
    return session_for(user, reset=True)


@router.post("/change-password")
def change_password(
    payload: NewPassword,
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    user = get_current_user(credentials, db)
    # Only a login made with an emailed code may set a password without the old one
    if not jwt.get_unverified_claims(credentials.credentials).get("reset"):
        raise HTTPException(status_code=403, detail="Use Forgot password to change your password")
    user.hashed_password = hash_password(payload.password)
    db.commit()
    return session_for(user)


@router.post("/accept-invite")
def accept_invite(payload: AcceptInvite, db: Session = Depends(get_db)):
    invite = db.query(AdminInvite).filter(AdminInvite.token_hash == hash_secret(payload.token)).first()
    if invite is None or invite.expires_at <= utcnow() or find_user(db, invite.email):
        raise HTTPException(status_code=400, detail="This invitation is no longer valid. Ask the admin to send a new one.")

    base = invite.email.split("@")[0][:40]
    username, number = base, 1
    while db.query(User).filter(User.username == username).first():
        number += 1
        username = f"{base}{number}"

    user = User(username=username, email=invite.email, hashed_password=hash_password(payload.password), is_active=True)
    db.add(user)
    db.delete(invite)
    db.commit()
    return session_for(user)
