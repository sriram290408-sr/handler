from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from models.temp_access import TempAccess
from models.user import User
from services.temp_access import is_active

# 🔥 Make it less strict
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header missing",
        )

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm],
        )

        email: str | None = payload.get("sub")

        if email is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

    except JWTError as e:
        print("JWT ERROR:", str(e))  # 🔥 IMPORTANT FOR DEBUG
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is invalid or expired",
        )

    user = db.query(User).filter(User.email == email).first()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User inactive",
        )

    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    # There is no sign-up, so every account is an admin unless ADMIN_EMAILS narrows it.
    admins = {e.strip().lower() for e in settings.admin_emails.split(",") if e.strip()}
    if admins and current_user.email.lower() not in admins:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin accounts can use this page.",
        )
    return current_user


def get_attendance_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User | TempAccess:
    """An admin, or a temporary user inside their time. Only for student attendance."""
    subject = ""
    if credentials is not None:
        try:
            subject = jwt.decode(
                credentials.credentials, settings.secret_key, algorithms=[settings.algorithm]
            ).get("sub") or ""
        except JWTError:
            pass

    if not subject.startswith("temp:"):
        return get_current_user(credentials, db)

    row = db.get(TempAccess, int(subject.removeprefix("temp:")))
    if row is None or not is_active(row):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your temporary access has ended",
        )
    return row
