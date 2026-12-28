from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from core.dependencies import get_current_user
from database import get_db
from models.attendence import Attendance
from models.message_settings import MessageSettings
from models.student import Student

# Every login in this app is an administrator account.
router = APIRouter(prefix="/messages", tags=["Messages"], dependencies=[Depends(get_current_user)])


class SettingsBody(BaseModel):
    working_days: list[int] = Field(min_length=1, max_length=7)
    send_time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    template: str = Field(min_length=1, max_length=500)


def load(db: Session) -> MessageSettings:
    row = db.get(MessageSettings, 1)
    if row is None:
        row = MessageSettings(id=1)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def dump(row: MessageSettings) -> dict:
    return {
        "working_days": [int(d) for d in row.working_days.split(",")],
        "send_time": row.send_time,
        "template": row.template,
    }


@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    return dump(load(db))


@router.put("/settings")
def save_settings(body: SettingsBody, db: Session = Depends(get_db)):
    row = load(db)
    row.working_days = ",".join(str(d) for d in sorted(set(body.working_days)) if 1 <= d <= 7)
    row.send_time = body.send_time
    row.template = body.template
    db.commit()
    return dump(row)


@router.get("/absent")
def absent_students(date: date, db: Session = Depends(get_db)):
    """Only students actually saved as absent; unmarked students are not included."""
    rows = (
        db.query(Student)
        .join(Attendance, Attendance.student_id == Student.id)
        .filter(Attendance.date == date, Attendance.status == "absent")
        .order_by(Student.standard, Student.name)
        .all()
    )
    return [
        {"id": s.id, "name": s.name, "standard": s.standard, "phone": s.parent_phone_number}
        for s in rows
    ]
