import hmac
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from config import settings
from core.dependencies import require_admin
from database import get_db
from models.attendence import Attendance
from models.message_settings import MessageExcluded, MessageLog, MessageSettings
from models.student import Student
from services.whatsapp import is_connected, send_template, whatsapp_number

router = APIRouter(prefix="/messages", tags=["Messages"], dependencies=[Depends(require_admin)])
# Called by the scheduler, which has a shared secret instead of a login.
scheduler_router = APIRouter(prefix="/messages", tags=["Messages"])

IST = timezone(timedelta(hours=5, minutes=30))
MAX_ATTEMPTS = 3
BATCH = 50  # anyone left over is picked up by the next run


class SettingsBody(BaseModel):
    working_days: list[int] = Field(min_length=1, max_length=7)
    send_time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    template: str = Field(min_length=1, max_length=500)
    auto_enabled: bool = False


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
        "auto_enabled": row.auto_enabled,
        "connected": is_connected() and bool(settings.cron_secret),
    }


def student_row(s: Student) -> dict:
    return {"id": s.id, "name": s.name, "standard": s.standard, "phone": s.parent_phone_number}


def absent_on(db: Session, day: date):
    """Only students actually saved as absent; unmarked students are not included."""
    return (
        db.query(Student)
        .join(Attendance, Attendance.student_id == Student.id)
        .filter(Attendance.date == day, Attendance.status == "absent")
        .order_by(Student.standard, Student.name)
        .all()
    )


@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    return dump(load(db))


@router.put("/settings")
def save_settings(body: SettingsBody, db: Session = Depends(get_db)):
    row = load(db)
    row.working_days = ",".join(str(d) for d in sorted(set(body.working_days)) if 1 <= d <= 7)
    row.send_time = body.send_time
    row.template = body.template
    row.auto_enabled = body.auto_enabled
    db.commit()
    return dump(row)


@router.get("/absent")
def absent_students(date: date, db: Session = Depends(get_db)):
    excluded = {r.student_id for r in db.query(MessageExcluded)}
    logs = {r.student_id: r for r in db.query(MessageLog).filter(MessageLog.date == date)}
    return [
        {
            **student_row(s),
            "removed": s.id in excluded,
            "status": logs[s.id].status if s.id in logs else None,
            "error": logs[s.id].error if s.id in logs else None,
        }
        for s in absent_on(db, date)
    ]


@router.get("/removed")
def removed_students(db: Session = Depends(get_db)):
    rows = (
        db.query(Student)
        .join(MessageExcluded, MessageExcluded.student_id == Student.id)
        .order_by(Student.name)
        .all()
    )
    return [student_row(s) for s in rows]


@router.put("/removed/{student_id}", status_code=204)
def remove_student(student_id: int, db: Session = Depends(get_db)):
    if db.get(Student, student_id) is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if db.get(MessageExcluded, student_id) is None:
        db.add(MessageExcluded(student_id=student_id))
        db.commit()


@router.delete("/removed/{student_id}", status_code=204)
def add_student_back(student_id: int, db: Session = Depends(get_db)):
    db.query(MessageExcluded).filter(MessageExcluded.student_id == student_id).delete()
    db.commit()


def claim(db: Session, student_id: int, day: date) -> MessageLog | None:
    """Reserves today's message for a student; None if it is sent, in progress or out of retries."""
    log = db.query(MessageLog).filter_by(student_id=student_id, date=day).first()
    if log is None:
        log = MessageLog(student_id=student_id, date=day, status="sending", attempts=1)
        db.add(log)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            return None
        return log
    taken = (
        db.query(MessageLog)
        .filter(MessageLog.id == log.id, MessageLog.status == "failed", MessageLog.attempts < MAX_ATTEMPTS)
        .update({"status": "sending", "attempts": MessageLog.attempts + 1}, synchronize_session=False)
    )
    db.commit()
    return log if taken else None


def send_due(db: Session, now: datetime) -> dict:
    row = load(db)
    today = now.date()
    if not row.auto_enabled:
        return {"skipped": "Automatic sending is off"}
    if str(today.isoweekday()) not in row.working_days.split(","):
        return {"skipped": "Not a working day"}
    if now.strftime("%H:%M") < row.send_time:
        return {"skipped": "Not time yet"}
    if not is_connected():
        return {"skipped": "WhatsApp is not connected"}

    excluded = {r.student_id for r in db.query(MessageExcluded)}
    result = {"sent": 0, "failed": 0}
    for student in absent_on(db, today):
        if result["sent"] + result["failed"] >= BATCH:
            break
        if student.id in excluded:
            continue
        log = claim(db, student.id, today)
        if log is None:
            continue
        try:
            number = whatsapp_number(student.parent_phone_number)
            if number is None:
                raise RuntimeError("Phone number is not valid")
            send_template(number, [student.name, str(student.standard), today.strftime("%d/%m/%Y")])
            log.status, log.error = "sent", None
            result["sent"] += 1
        except Exception as e:
            log.status, log.error = "failed", str(e)[:300]
            result["failed"] += 1
        db.commit()
    return result


@scheduler_router.post("/run")
def run(x_cron_secret: str = Header(default=""), db: Session = Depends(get_db)):
    if not settings.cron_secret:
        raise HTTPException(status_code=503, detail="CRON_SECRET is not set")
    if not hmac.compare_digest(x_cron_secret.encode(), settings.cron_secret.encode()):
        raise HTTPException(status_code=401, detail="Wrong scheduler secret")
    return send_due(db, datetime.now(IST))
