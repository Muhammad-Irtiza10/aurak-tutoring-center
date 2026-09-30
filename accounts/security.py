import secrets

from django.conf import settings
from django.contrib.auth.hashers import identify_hasher, make_password
from rest_framework.throttling import SimpleRateThrottle

MAX_OTP_ATTEMPTS = 5


class _IPRateThrottle(SimpleRateThrottle):
    """Throttle by client IP even when a token is sent, so a logged-in attacker can't bypass it."""

    def get_ident(self, request):
        # Behind Cloudflare the last X-Forwarded-For hop is a rotating Cloudflare edge IP, so use the
        # header Cloudflare sets to the real client IP. Only trusted when the setting says a CDN is in front.
        header = getattr(settings, "CLIENT_IP_HEADER", None)
        if header:
            value = request.META.get(header, "").strip()
            if value:
                return value
        return super().get_ident(request)

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class LoginThrottle(_IPRateThrottle):
    scope = "login"


class OtpThrottle(_IPRateThrottle):
    scope = "otp"


class EmailSendThrottle(_IPRateThrottle):
    scope = "email_send"


class AdminLoginThrottle(_IPRateThrottle):
    scope = "login"


def throttled_admin_login(request, extra_context=None):
    """The Django admin login shares the API login limit, so /admin/ can't be used to brute-force passwords."""
    from django.contrib import admin
    from django.http import HttpResponse

    if request.method == "POST":
        throttle = AdminLoginThrottle()
        if not throttle.allow_request(request, None):
            return HttpResponse("Too many login attempts. Please wait a minute and try again.", status=429)
    return admin.site.login(request, extra_context)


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
