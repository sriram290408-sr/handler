from sqlalchemy import (
    DDL,
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    event,
    func,
)

from database import Base

DEFAULT_TEMPLATE = (
    "Dear parent, {name} (Grade {standard}) was marked absent on {date}. "
    "Please contact the school if this is unexpected."
)


class MessageSettings(Base):
    __tablename__ = "message_settings"

    id = Column(Integer, primary_key=True)
    working_days = Column(String(20), nullable=False, default="1,2,3,4,5,6")  # 1 = Monday
    send_time = Column(String(5), nullable=False, default="10:00")  # India time
    template = Column(String(500), nullable=False, default=DEFAULT_TEMPLATE)
    auto_enabled = Column(Boolean, nullable=False, default=False)


class MessageExcluded(Base):
    """Students the admin has removed from messaging."""

    __tablename__ = "message_excluded"

    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), primary_key=True)


class MessageLog(Base):
    """One row per student per day, so nobody is messaged twice."""

    __tablename__ = "message_log"
    __table_args__ = (UniqueConstraint("student_id", "date", name="uq_message_day"),)

    id = Column(Integer, primary_key=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String(10), nullable=False, default="sending")  # sending, sent, failed
    attempts = Column(Integer, nullable=False, default=1)
    error = Column(String(300))
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


# Keep the tables closed to Supabase's public key; the backend owns them, so it is unaffected.
for model in (MessageSettings, MessageExcluded, MessageLog):
    event.listen(
        model.__table__,
        "after_create",
        DDL(f"ALTER TABLE {model.__tablename__} ENABLE ROW LEVEL SECURITY").execute_if(dialect="postgresql"),
    )
