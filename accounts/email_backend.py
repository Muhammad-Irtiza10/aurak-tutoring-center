import json
import logging
import urllib.error
import urllib.request
from email.utils import parseaddr

from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)

BREVO_URL = "https://api.brevo.com/v3/smtp/email"


class BrevoEmailBackend(BaseEmailBackend):
    """Sends mail over HTTPS via Brevo, since Render's free tier blocks SMTP ports."""

    def send_messages(self, email_messages):
        # Brevo only accepts verified senders, so the configured sender replaces whatever the caller passed.
        name, address = parseaddr(settings.DEFAULT_FROM_EMAIL)
        sender = {"email": address, "name": name or "AURAK Tutoring Center"}
        sent = 0
        for message in email_messages:
            recipients = [{"email": r} for r in message.to]
            if not recipients:
                continue
            payload = {
                "sender": sender,
                "to": recipients,
                "subject": message.subject,
                "textContent": message.body or " ",
            }
            if message.cc:
                payload["cc"] = [{"email": r} for r in message.cc]
            if message.bcc:
                payload["bcc"] = [{"email": r} for r in message.bcc]
            for content, mimetype in getattr(message, "alternatives", []):
                if mimetype == "text/html":
                    payload["htmlContent"] = content
            request = urllib.request.Request(
                BREVO_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "api-key": settings.BREVO_API_KEY,
                    "accept": "application/json",
                    "content-type": "application/json",
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(request, timeout=settings.EMAIL_TIMEOUT) as response:
                    response.read()
                sent += 1
            except urllib.error.HTTPError as error:
                detail = error.read().decode("utf-8", "replace")
                logger.error("Brevo rejected email to %s: %s %s", message.to, error.code, detail)
                if not self.fail_silently:
                    raise
            except (urllib.error.URLError, TimeoutError) as error:
                logger.error("Could not reach Brevo for email to %s: %s", message.to, error)
                if not self.fail_silently:
                    raise
        return sent
