from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from pydantic import BaseModel, Field

from core.security import create_access_token, verify_password
from database import get_db
from models.temp_access import TempAccess
from models.user import User
from schemas.user import LoginRequest, TokenResponse
from services.temp_access import MAX_ATTEMPTS, SESSION_MINUTES, hash_otp, normalize_phone, utcnow

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    try:
        user = db.query(User).filter(User.email == payload.email).first()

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

        token = create_access_token(subject=user.email)

        return TokenResponse(
            access_token=token,
            username=user.username,
            email=user.email,
        )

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
