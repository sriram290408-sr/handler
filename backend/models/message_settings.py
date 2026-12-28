from sqlalchemy import DDL, Column, Integer, String, event

from database import Base

DEFAULT_TEMPLATE = (
    "Dear parent, {name} (Grade {standard}) was marked absent on {date}. "
    "Please contact the school if this is unexpected."
)


class MessageSettings(Base):
    __tablename__ = "message_settings"

    id = Column(Integer, primary_key=True)
    working_days = Column(String(20), nullable=False, default="1,2,3,4,5,6")  # 1 = Monday
    send_time = Column(String(5), nullable=False, default="10:00")
    template = Column(String(500), nullable=False, default=DEFAULT_TEMPLATE)


# Keep the table closed to Supabase's public key; the backend owns it, so it is unaffected.
event.listen(
    MessageSettings.__table__,
    "after_create",
    DDL("ALTER TABLE message_settings ENABLE ROW LEVEL SECURITY").execute_if(dialect="postgresql"),
)
