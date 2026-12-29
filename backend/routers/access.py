import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from core.dependencies import require_admin
from database import get_db
from models.temp_access import TempAccess
from services.temp_access import (
    MAX_ATTEMPTS,
    OTP_MINUTES,
    hash_otp,
    is_active,
    normalize_phone,
    session_end,
    utcnow,
)

router = APIRouter(prefix="/access", tags=["Temporary access"], dependencies=[Depends(require_admin)])


class AccessBody(BaseModel):
    phone: str = Field(max_length=20)
    name: str = Field(default="", max_length=100)


def describe(row: TempAccess) -> dict:
    if row.revoked:
        state = "ended"
    elif row.login_at:
        state = "active" if is_active(row) else "ended"
    elif row.attempts >= MAX_ATTEMPTS:
        state = "locked"
    else:
        state = "waiting" if utcnow() < row.otp_expires_at else "expired"
    until = session_end(row) if row.login_at else row.otp_expires_at
    return {"id": row.id, "phone": row.phone, "name": row.name, "state": state, "until": f"{until.isoformat()}Z"}


@router.get("")
def list_access(db: Session = Depends(get_db)):
    rows = db.query(TempAccess).order_by(TempAccess.id.desc()).limit(30).all()
    return [describe(r) for r in rows]


@router.post("", status_code=201)
def create_access(body: AccessBody, db: Session = Depends(get_db)):
    phone = normalize_phone(body.phone)
    if not 10 <= len(phone) <= 15:
        raise HTTPException(status_code=400, detail="Enter a valid mobile number")
    # A new OTP ends anything issued earlier to the same number
    db.query(TempAccess).filter(TempAccess.phone == phone).update({"revoked": True})
    otp = f"{secrets.randbelow(10**6):06d}"
    now = utcnow()
    row = TempAccess(
        phone=phone,
        name=body.name.strip() or None,
        otp_hash=hash_otp(phone, otp),
        created_at=now,
        otp_expires_at=now + timedelta(minutes=OTP_MINUTES),
    )
    db.add(row)
    db.commit()
    return {**describe(row), "otp": otp}  # the only time the OTP is shown


@router.delete("/{access_id}", status_code=204)
def end_access(access_id: int, db: Session = Depends(get_db)):
    db.query(TempAccess).filter(TempAccess.id == access_id).update({"revoked": True})
    db.commit()
