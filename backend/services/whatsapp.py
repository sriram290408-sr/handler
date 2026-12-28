"""Sends an approved template through Meta's WhatsApp Cloud API."""

import json
import re
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from config import settings


def is_connected() -> bool:
    return bool(settings.whatsapp_token and settings.whatsapp_phone_id and settings.whatsapp_template)


def whatsapp_number(phone: str | None) -> str | None:
    """Adds the country code; 10-digit numbers are treated as Indian."""
    digits = re.sub(r"\D", "", phone or "").lstrip("0")
    if len(digits) == 10:
        return f"91{digits}"
    return digits if len(digits) > 10 else None


def send_template(number: str, values: list[str]) -> None:
    body = {
        "messaging_product": "whatsapp",
        "to": number,
        "type": "template",
        "template": {
            "name": settings.whatsapp_template,
            "language": {"code": settings.whatsapp_language},
            "components": [
                {"type": "body", "parameters": [{"type": "text", "text": v} for v in values]}
            ],
        },
    }
    request = Request(
        f"https://graph.facebook.com/{settings.whatsapp_phone_id}/messages",
        data=json.dumps(body).encode(),
        headers={
            "Authorization": f"Bearer {settings.whatsapp_token}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urlopen(request, timeout=15):
            pass
    except HTTPError as e:
        try:
            detail = json.load(e)["error"]["message"]
        except Exception:
            detail = f"WhatsApp returned status {e.code}"
        raise RuntimeError(detail) from e
