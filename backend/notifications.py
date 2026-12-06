import ipaddress
import logging
import os
import re
from datetime import datetime, timezone
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

import httpx
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from db import insert  # noqa: E402

logger = logging.getLogger(__name__)

EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ["EMERGENT_EMAIL_KEY"]
EMAIL_FROM_NAME = os.environ["EMAIL_FROM_NAME"]
EMAIL_REPLY_TO = os.environ.get("EMAIL_REPLY_TO")
APP_URL = os.environ.get("APP_URL", "").rstrip("/")
BREVO_API_KEY = os.environ.get("BREVO_API_KEY", "").strip()
BREVO_SENDER_EMAIL = os.environ.get("BREVO_SENDER_EMAIL", "").strip()

_SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "goo.gl", "rebrand.ly")
_CRED_ASK = ("reply with your password", "reply with the code", "send your password", "cvv",
             "send us your password", "enter your password below", "confirm your card number",
             "your full card number", "seed phrase", "recovery phrase", "verify your card",
             "social security number", "confirm your bank details")
_HOSTISH = re.compile(r"\b(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)


def _host_ok(host: str) -> bool:
    if not host or "xn--" in host:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        pass
    return not any(host == s or host.endswith("." + s) for s in _SHORTENERS)


def _same_site(shown: str, real: str) -> bool:
    return shown == real or real.endswith("." + shown) or shown.endswith("." + real)


class _EmailScan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags, self.urls, self.anchors = set(), [], []
        self._href, self._text = None, []

    def handle_starttag(self, tag, attrs):
        self.tags.add(tag.lower())
        self.urls += [v for k, v in attrs if k.lower() in ("href", "src") and v]
        if tag.lower() == "a":
            self._href = dict((k.lower(), v) for k, v in attrs).get("href")
            self._text = []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, "".join(self._text)))
            self._href, self._text = None, []


def _assert_safe_email(subject: str, html: str) -> None:
    scan = _EmailScan()
    scan.feed(html)
    if scan.tags & {"form", "input", "textarea", "select"}:
        raise ValueError("No forms or input fields in email (G2)")
    body = f"{subject}\n{html}".lower()
    for p in _CRED_ASK:
        if p in body:
            raise ValueError(f"Email asks the recipient for credentials: {p!r} (G2)")
    for url in scan.urls:
        low = url.strip().lower()
        if low.startswith(("mailto:", "tel:", "cid:", "#")):
            continue
        if not low.startswith("https://"):
            raise ValueError(f"Email links/assets must be absolute https: {url!r} (G3)")
        host = urlparse(low).hostname or ""
        if not _host_ok(host) or urlparse(low).username is not None:
            raise ValueError(f"Shortened, numeric-host or credential-bearing URL: {url!r} (G3)")
    for href, text in scan.anchors:
        real = urlparse(href.strip().lower()).hostname or ""
        if not real:
            continue
        for m in _HOSTISH.finditer(text):
            if not _same_site(m.group(1).lower(), real):
                raise ValueError(f"Anchor text {m.group(1)!r} != real link host {real!r} (G3)")


async def send_email(*, to: str, subject: str, html: str, reply_to: str | None = None) -> str | None:
    _assert_safe_email(subject, html)
    payload = {"to": [to], "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME}
    if reply_to or EMAIL_REPLY_TO:
        payload["contact_email"] = reply_to or EMAIL_REPLY_TO
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{EMAIL_BASE_URL}/api/v1/email/send",
                headers={"X-Email-Key": EMAIL_KEY},
                json=payload,
            )
        resp.raise_for_status()
        return resp.json().get("id")
    except httpx.HTTPStatusError as e:
        try:
            code = e.response.json().get("code", "")
        except ValueError:
            code = ""
        if code in ("insufficient_credits", "integration_disabled", "daily_limit_reached"):
            logger.warning("Email paused: %s (%s)", code, e.response.status_code)
            return None
        logger.error("Email send failed: %s", e.response.status_code)
        return None
    except Exception as e:
        logger.error("Email send error: %s", type(e).__name__)
        return None


def password_reset_email_configured() -> bool:
    return bool(
        (BREVO_API_KEY and BREVO_SENDER_EMAIL)
        or EMAIL_KEY.strip().lower() not in {"", "local-dev"}
    )


async def send_password_reset_email(*, to: str, subject: str, html: str) -> str | None:
    if not (BREVO_API_KEY and BREVO_SENDER_EMAIL):
        return await send_email(to=to, subject=subject, html=html)

    _assert_safe_email(subject, html)
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={"api-key": BREVO_API_KEY},
                json={
                    "sender": {"email": BREVO_SENDER_EMAIL, "name": EMAIL_FROM_NAME},
                    "to": [{"email": to}],
                    "subject": subject,
                    "htmlContent": html,
                },
            )
        response.raise_for_status()
        return response.json().get("messageId")
    except (httpx.HTTPError, ValueError) as error:
        logger.warning("Brevo password reset email failed: %s", type(error).__name__)
        return None


async def send_callmebot(message: str) -> tuple[bool, int, str]:
    params = {
        "phone": os.environ.get("CALLMEBOT_PHONE", ""),
        "text": message,
        "apikey": os.environ.get("CALLMEBOT_API_KEY", ""),
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get("https://api.callmebot.com/whatsapp.php", params=params)
        return response.is_success, response.status_code, response.text[:500]
    except httpx.HTTPError as exc:
        return False, 0, str(exc)[:500]


def _rupees(price) -> str:
    try:
        return "Rs " + format(int(price), ",d").replace(",", ",")
    except (TypeError, ValueError):
        return "On request"


def _enquiry_html(enq: dict) -> str:
    rows = "".join(
        "<tr>"
        f"<td style='padding:8px 12px;border-bottom:1px solid #eee;color:#12261E;font-size:13px'>{escape(str(i.get('title', '')))}</td>"
        f"<td style='padding:8px 12px;border-bottom:1px solid #eee;color:#526B60;font-size:13px'>{escape(str(i.get('vendor_name', '')))}</td>"
        f"<td style='padding:8px 12px;border-bottom:1px solid #eee;color:#12261E;font-size:13px'>{_rupees(i.get('price')) if i.get('price') else 'On request'}</td>"
        "</tr>"
        for i in enq.get("items", [])
    )
    return (
        "<table role='presentation' width='100%' style='background:#FAF6EE;padding:24px;font-family:Arial,sans-serif'><tr><td align='center'>"
        "<table role='presentation' style='max-width:560px;width:100%'><tr><td>"
        f"<h2 style='color:#0D3B2E;margin:0 0 8px;font-size:20px'>New enquiry {escape(enq.get('id', ''))}</h2>"
        "<p style='color:#526B60;font-size:14px;margin:0 0 16px'>A family just sent an enquiry through Samarpana Concepts.</p>"
        "<table role='presentation' style='background:#ffffff;border-radius:12px;width:100%;border-collapse:collapse'>"
        f"<tr><td style='padding:10px 12px;color:#526B60;font-size:13px;width:120px'>Name</td><td style='padding:10px 12px;color:#12261E;font-size:14px'><strong>{escape(str(enq.get('name', '')))}</strong></td></tr>"
        f"<tr><td style='padding:10px 12px;color:#526B60;font-size:13px'>Phone</td><td style='padding:10px 12px;color:#12261E;font-size:14px'>{escape(str(enq.get('phone', '')))}</td></tr>"
        f"<tr><td style='padding:10px 12px;color:#526B60;font-size:13px'>Event date</td><td style='padding:10px 12px;color:#12261E;font-size:14px'>{escape(str(enq.get('event_date') or 'Not set'))}</td></tr>"
        f"<tr><td style='padding:10px 12px;color:#526B60;font-size:13px'>District</td><td style='padding:10px 12px;color:#12261E;font-size:14px'>{escape(str(enq.get('district') or 'Not set'))}</td></tr>"
        f"<tr><td style='padding:10px 12px;color:#526B60;font-size:13px'>Notes</td><td style='padding:10px 12px;color:#12261E;font-size:14px'>{escape(str(enq.get('notes') or '-'))}</td></tr>"
        "</table>"
        "<h3 style='color:#0D3B2E;margin:20px 0 8px;font-size:16px'>Packages requested</h3>"
        f"<table role='presentation' style='background:#ffffff;border-radius:12px;width:100%;border-collapse:collapse'>{rows}</table>"
        f"<p style='margin:22px 0 4px'><a href='{APP_URL}/concierge' style='background:#0D3B2E;color:#FAF6EE;padding:12px 22px;border-radius:999px;text-decoration:none;font-size:13px'>Open the concierge panel</a></p>"
        f"<p style='font-size:12px;color:#8a8a8a;margin-top:18px'>Sent by {escape(EMAIL_FROM_NAME)}. We never ask for your password or card details by email.</p>"
        "</td></tr></table></td></tr></table>"
    )


async def notify_new_enquiry(enq: dict) -> dict:
    ref = enq.get("id", "")
    result = {"type": "enquiry_alert", "ref": ref, "email_ok": False, "email_id": None,
              "wa_ok": False, "wa_status": None, "created_at": datetime.now(timezone.utc).isoformat()}

    owner = os.environ.get("OWNER_EMAIL", "")
    subject = f"New enquiry {ref} - {EMAIL_FROM_NAME}"
    html = _enquiry_html(enq)
    if owner:
        try:
            result["email_id"] = await send_email(to=owner, subject=subject, html=html)
            result["email_ok"] = result["email_id"] is not None
        except Exception as e:
            logger.warning("Owner email failed for %s: %s", ref, e)

    wa_key = os.environ.get("CALLMEBOT_API_KEY", "")
    wa_phone = os.environ.get("CALLMEBOT_PHONE", "")
    if wa_phone and wa_key and "placeholder" not in wa_key:
        lines = [
            f"New enquiry {ref}",
            f"{enq.get('name', '')} - {enq.get('phone', '')}",
            f"{enq.get('district') or ''} - {len(enq.get('items', []))} item(s)",
        ]
        ok, status, body = await send_callmebot("\n".join(lines))
        result.update({"wa_ok": ok, "wa_status": f"{status}: {body[:120]}"})
    else:
        result["wa_status"] = "skipped: CallMeBot not activated yet"

    try:
        await insert("notification_logs", result)
    except Exception:
        pass
    logger.info("Enquiry notification for %s: email_ok=%s wa=%s", ref, result["email_ok"], result["wa_status"])
    return result
