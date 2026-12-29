from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from config import settings
from core.security import hash_password
from database import Base, SessionLocal, engine

# Import all models before create_all
from models.user import User
from models.student import Student
from models.attendence import Attendance
from models.teacher import Teacher
from models.teacher_attendance import TeacherAttendance

from models.message_settings import MessageExcluded, MessageLog, MessageSettings

from models.temp_access import TempAccess

from models.admin_auth import AdminInvite, PasswordReset

from routers import access, admins, auth, student, dashboard, attendence, teacher, messages


def seed_default_admin():
    db = SessionLocal()

    try:
        if db.query(User).first():
            return

        db_user = User(
            username=settings.admin_username,
            email=settings.admin_email,
            hashed_password=hash_password(settings.admin_password),
            is_active=True,
        )

        db.add(db_user)
        db.commit()

    except Exception as e:
        print("Seed error:", e)

    finally:
        db.close()


def add_missing_columns():
    # create_all does not change a table that already exists
    columns = {c["name"] for c in inspect(engine).get_columns("message_settings")}
    if "auto_enabled" not in columns:
        with engine.begin() as connection:
            connection.execute(
                text("ALTER TABLE message_settings ADD COLUMN auto_enabled BOOLEAN NOT NULL DEFAULT FALSE")
            )


app = FastAPI(title="Student Management API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://sriram290408-sr.github.io",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    print("App starting...")

    Base.metadata.create_all(bind=engine)
    add_missing_columns()

    seed_default_admin()


app.include_router(auth.router)
app.include_router(access.router)
app.include_router(admins.router)
app.include_router(student.router)
app.include_router(dashboard.router)
app.include_router(attendence.router)
app.include_router(teacher.router)
app.include_router(messages.router)
app.include_router(messages.scheduler_router)


@app.get("/")
def root():
    return {
        "message": "Student Management API running",
    }