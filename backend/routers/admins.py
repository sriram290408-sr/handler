import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy import func
from sqlalchemy.orm import Session

from config import settings
from core.dependencies import require_admin
from core.security import hash_secret
from database import get_db
from models.admin_auth import AdminInvite, PasswordReset
from models.user import User
from services.email import is_configured, send_email
from services.temp_access import utcnow

router = APIRouter(prefix="/admins", tags=["Admins"])

INVITE_HOURS = 48


class InviteBody(BaseModel):
    email: EmailStr


@router.get("")
def list_admins(me: User = Depends(require_admin), db: Session = Depends(get_db)):
    return {
        "admins": [
            {"id": u.id, "username": u.username, "email": u.email, "you": u.id == me.id}
            for u in db.query(User).order_by(User.id)
        ],
        "invites": [
            {"id": i.id, "email": i.email, "expired": i.expires_at <= utcnow()}
            for i in db.query(AdminInvite).order_by(AdminInvite.id)
        ],
    }


@router.post("/invites", status_code=201)
def invite_admin(body: InviteBody, me: User = Depends(require_admin), db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.query(User).filter(func.lower(User.email) == email).first():
        raise HTTPException(status_code=409, detail="That email is already an admin")

    token = secrets.token_urlsafe(32)
    invite = db.query(AdminInvite).filter(AdminInvite.email == email).first()
    if invite is None:
        invite = AdminInvite(email=email)
        db.add(invite)
    # Inviting again replaces the earlier link
    invite.token_hash = hash_secret(token)
    invite.expires_at = utcnow() + timedelta(hours=INVITE_HOURS)
    db.commit()

    # The token is after # so it is not sent to the web host or kept in its logs
    link = f"{settings.app_url.rstrip('/')}/accept-invite#{token}"
    if is_configured():
        try:
            send_email(
                email,
                "You are invited to Handler",
                f"{me.username} invited you to be an admin on Handler.\n\n"
                f"Choose your password here (the link works for {INVITE_HOURS} hours):\n{link}",
            )
            return {"sent": True, "email": email}
        except Exception as e:
            print("EMAIL ERROR:", str(e))
    return {"sent": False, "email": email, "link": link}


@router.delete("/invites/{invite_id}", status_code=204)
def cancel_invite(invite_id: int, _me: User = Depends(require_admin), db: Session = Depends(get_db)):
    db.query(AdminInvite).filter(AdminInvite.id == invite_id).delete()
    db.commit()


@router.delete("/{user_id}", status_code=204)
def remove_admin(user_id: int, me: User = Depends(require_admin), db: Session = Depends(get_db)):
    # Nobody can remove themselves, so at least one admin always remains
    if user_id == me.id:
        raise HTTPException(status_code=400, detail="You cannot remove yourself")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Admin not found")
    db.query(PasswordReset).filter(PasswordReset.user_id == user_id).delete()
    db.delete(user)
    db.commit()
