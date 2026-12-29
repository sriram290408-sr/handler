from sqlalchemy import DDL, Column, DateTime, ForeignKey, Integer, String, event

from database import Base

# All times are UTC without a time zone


class AdminInvite(Base):
    """An emailed invitation; the account is created when the person chooses a password."""

    __tablename__ = "admin_invite"

    id = Column(Integer, primary_key=True)
    email = Column(String(255), nullable=False, unique=True)
    token_hash = Column(String(64), nullable=False, unique=True)
    expires_at = Column(DateTime, nullable=False)


class PasswordReset(Base):
    __tablename__ = "password_reset"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    code_hash = Column(String(64), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    attempts = Column(Integer, nullable=False, default=0)
    sent_at = Column(DateTime, nullable=False)
    window_start = Column(DateTime, nullable=False)  # limits how many codes go out per hour
    window_count = Column(Integer, nullable=False, default=1)


# Keep the tables closed to Supabase's public key; the backend owns them, so it is unaffected.
for model in (AdminInvite, PasswordReset):
    event.listen(
        model.__table__,
        "after_create",
        DDL(f"ALTER TABLE {model.__tablename__} ENABLE ROW LEVEL SECURITY").execute_if(dialect="postgresql"),
    )
