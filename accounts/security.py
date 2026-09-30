import secrets

from django.contrib.auth.hashers import identify_hasher, make_password
from rest_framework.throttling import SimpleRateThrottle

MAX_OTP_ATTEMPTS = 5


class _IPRateThrottle(SimpleRateThrottle):
    """Throttle by client IP even when a token is sent, so a logged-in attacker can't bypass it."""

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class LoginThrottle(_IPRateThrottle):
    scope = "login"


class OtpThrottle(_IPRateThrottle):
    scope = "otp"


class EmailSendThrottle(_IPRateThrottle):
    scope = "email_send"


def generate_otp():
    return f"{secrets.randbelow(1_000_000):06d}"


def otp_matches(pending, submitted):
    """Compare in constant time and count failures; after too many, the pending registration is discarded."""
    if secrets.compare_digest(str(pending.otp), str(submitted)):
        return True
    pending.attempts += 1
    if pending.attempts >= MAX_OTP_ATTEMPTS:
        pending.delete()
    else:
        pending.save(update_fields=["attempts"])
    return False


def hash_registration_password(registration_data):
    """Registration data waits in the database for OTP/approval, so never keep the raw password there."""
    data = dict(registration_data)
    data["password"] = make_password(data["password"])
    return data


def is_password_hash(value):
    try:
        identify_hasher(value)
        return True
    except (ValueError, TypeError):
        return False


def sniff_image_type(head):
    if head.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head[:6] in (b"GIF87a", b"GIF89a"):
        return "gif"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    return None
