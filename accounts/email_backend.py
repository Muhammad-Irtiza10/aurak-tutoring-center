import base64
import json
import logging
import urllib.error
import urllib.request
from email.utils import parseaddr

from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)


class _HttpsEmailBackend(BaseEmailBackend):
    """Base for providers reached over HTTPS, since Render's free tier blocks SMTP ports.

    Providers only accept verified senders, so the configured DEFAULT_FROM_EMAIL replaces
    whatever sender the caller passed.
    """

    provider = ""
    url = ""

    def headers(self):
        raise NotImplementedError

    def payload(self, message, sender_name, sender_email, html):
        raise NotImplementedError

    def accepted(self, body):
        return True

    def send_messages(self, email_messages):
        name, address = parseaddr(settings.DEFAULT_FROM_EMAIL)
        name = name or "AURAK Tutoring Center"
        sent = 0
        for message in email_messages:
            if not message.to:
                continue
            html = next((c for c, mimetype in getattr(message, "alternatives", []) if mimetype == "text/html"), None)
            request = urllib.request.Request(
                self.url,
                data=json.dumps(self.payload(message, name, address, html)).encode("utf-8"),
                headers={"accept": "application/json", "content-type": "application/json", **self.headers()},
                method="POST",
            )
            try:
                with urllib.request.urlopen(request, timeout=settings.EMAIL_TIMEOUT) as response:
                    body = response.read().decode("utf-8", "replace")
                if not self.accepted(body):
                    raise RuntimeError(f"{self.provider} did not accept the email: {body}")
                sent += 1
            except urllib.error.HTTPError as error:
                detail = error.read().decode("utf-8", "replace")
                logger.error("%s rejected email to %s: %s %s", self.provider, message.to, error.code, detail)
                if not self.fail_silently:
                    raise
            except (urllib.error.URLError, TimeoutError, RuntimeError) as error:
                logger.error("%s could not send email to %s: %s", self.provider, message.to, error)
                if not self.fail_silently:
                    raise
        return sent


class BrevoEmailBackend(_HttpsEmailBackend):
    provider = "Brevo"
    url = "https://api.brevo.com/v3/smtp/email"

    def headers(self):
        return {"api-key": settings.BREVO_API_KEY}

    def payload(self, message, sender_name, sender_email, html):
        data = {
            "sender": {"email": sender_email, "name": sender_name},
            "to": [{"email": r} for r in message.to],
            "subject": message.subject,
            "textContent": message.body or " ",
        }
        if message.cc:
            data["cc"] = [{"email": r} for r in message.cc]
        if message.bcc:
            data["bcc"] = [{"email": r} for r in message.bcc]
        if html:
            data["htmlContent"] = html
        return data


class MailjetEmailBackend(_HttpsEmailBackend):
    provider = "Mailjet"
    url = "https://api.mailjet.com/v3.1/send"

    def headers(self):
        token = base64.b64encode(f"{settings.MAILJET_API_KEY}:{settings.MAILJET_SECRET_KEY}".encode()).decode()
        return {"authorization": f"Basic {token}"}

    def payload(self, message, sender_name, sender_email, html):
        entry = {
            "From": {"Email": sender_email, "Name": sender_name},
            "To": [{"Email": r} for r in message.to],
            "Subject": message.subject,
            "TextPart": message.body or " ",
        }
        if message.cc:
            entry["Cc"] = [{"Email": r} for r in message.cc]
        if message.bcc:
            entry["Bcc"] = [{"Email": r} for r in message.bcc]
        if html:
            entry["HTMLPart"] = html
        return {"Messages": [entry]}

    def accepted(self, body):
        try:
            results = json.loads(body).get("Messages", [])
        except ValueError:
            return False
        return bool(results) and all(r.get("Status") == "success" for r in results)
