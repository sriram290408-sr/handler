import smtplib
import ssl
from email.message import EmailMessage

from config import settings


def is_configured() -> bool:
    return bool(settings.smtp_user and settings.smtp_password)


def send_email(to: str, subject: str, body: str) -> None:
    message = EmailMessage()
    message["From"] = f"Handler <{settings.smtp_user}>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    with smtplib.SMTP_SSL(
        settings.smtp_host, settings.smtp_port, timeout=20, context=ssl.create_default_context()
    ) as server:
        # Google shows app passwords with spaces
        server.login(settings.smtp_user, settings.smtp_password.replace(" ", ""))
        server.send_message(message)
