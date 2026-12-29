from sqlalchemy import DDL, Boolean, Column, DateTime, Integer, String, event

from database import Base


class TempAccess(Base):
    """A phone number the admin allows to take attendance for a short time."""

    __tablename__ = "temp_access"

    id = Column(Integer, primary_key=True)
    phone = Column(String(15), nullable=False, index=True)
    name = Column(String(100))
    otp_hash = Column(String(64), nullable=False)
    attempts = Column(Integer, nullable=False, default=0)
    revoked = Column(Boolean, nullable=False, default=False)
    # All times are UTC without a time zone
    created_at = Column(DateTime, nullable=False)
    otp_expires_at = Column(DateTime, nullable=False)
    login_at = Column(DateTime)


# Keep the table closed to Supabase's public key; the backend owns it, so it is unaffected.
event.listen(
    TempAccess.__table__,
    "after_create",
    DDL("ALTER TABLE temp_access ENABLE ROW LEVEL SECURITY").execute_if(dialect="postgresql"),
)
