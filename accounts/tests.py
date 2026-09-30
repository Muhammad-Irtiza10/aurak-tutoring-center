import json
from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Course


class _FakeResponse:
    def __init__(self, body=b'{"messageId":"x"}'):
        self.body = body

    def read(self):
        return self.body

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


@override_settings(
    EMAIL_BACKEND="accounts.email_backend.BrevoEmailBackend",
    BREVO_API_KEY="test-key",
    DEFAULT_FROM_EMAIL="AURAK Tutoring Center <auraktutoring.noreply@gmail.com>",
)
class BrevoEmailBackendTests(TestCase):
    def test_sends_through_brevo_with_verified_sender(self):
        with mock.patch("accounts.email_backend.urllib.request.urlopen", return_value=_FakeResponse()) as urlopen:
            sent = mail.send_mail(
                "Reset", "Plain body", "noreply@aurak.tutoring", ["student@example.com"],
                html_message="<p>Html body</p>",
            )

        self.assertEqual(sent, 1)
        request = urlopen.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(request.full_url, "https://api.brevo.com/v3/smtp/email")
        self.assertEqual(request.get_header("Api-key"), "test-key")
        self.assertEqual(payload["sender"], {"email": "auraktutoring.noreply@gmail.com", "name": "AURAK Tutoring Center"})
        self.assertEqual(payload["to"], [{"email": "student@example.com"}])
        self.assertEqual(payload["subject"], "Reset")
        self.assertEqual(payload["textContent"], "Plain body")
        self.assertEqual(payload["htmlContent"], "<p>Html body</p>")


@override_settings(
    EMAIL_BACKEND="accounts.email_backend.MailjetEmailBackend",
    MAILJET_API_KEY="pub",
    MAILJET_SECRET_KEY="priv",
    DEFAULT_FROM_EMAIL="AURAK Tutoring Center <auraktutoring.noreply@gmail.com>",
)
class MailjetEmailBackendTests(TestCase):
    def test_sends_through_mailjet_with_verified_sender(self):
        ok = _FakeResponse(b'{"Messages":[{"Status":"success"}]}')
        with mock.patch("accounts.email_backend.urllib.request.urlopen", return_value=ok) as urlopen:
            sent = mail.send_mail("OTP", "Your code is 123456", "noreply@aurak.tutoring", ["student@example.com"])

        self.assertEqual(sent, 1)
        request = urlopen.call_args.args[0]
        message = json.loads(request.data)["Messages"][0]
        self.assertEqual(request.full_url, "https://api.mailjet.com/v3.1/send")
        self.assertEqual(request.get_header("Authorization"), "Basic cHViOnByaXY=")
        self.assertEqual(message["From"], {"Email": "auraktutoring.noreply@gmail.com", "Name": "AURAK Tutoring Center"})
        self.assertEqual(message["To"], [{"Email": "student@example.com"}])
        self.assertEqual(message["TextPart"], "Your code is 123456")

    def test_mailjet_error_status_raises(self):
        bad = _FakeResponse(b'{"Messages":[{"Status":"error","Errors":[{"ErrorMessage":"sender not validated"}]}]}')
        with mock.patch("accounts.email_backend.urllib.request.urlopen", return_value=bad):
            with self.assertRaises(RuntimeError):
                mail.send_mail("OTP", "body", None, ["student@example.com"])


class LockedDownEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.student = User.objects.create_user(username="s1", email="s1@example.com", password="pw", role="STUDENT")
        self.staff = User.objects.create_user(username="st", email="st@example.com", password="pw", role="ADMIN", is_staff=True)

    def test_user_list_requires_admin(self):
        self.assertIn(self.client.get("/api/accounts/users/").status_code, (401, 403))
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get("/api/accounts/users/").status_code, 403)
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.get("/api/accounts/users/").status_code, 200)

    def test_courses_readable_by_all_but_only_staff_can_change(self):
        self.assertEqual(self.client.get("/api/catalog/courses/").status_code, 200)
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.post("/api/catalog/courses/", {"code": "X1", "name": "X"}).status_code, 403)
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.post("/api/catalog/courses/", {"code": "X1", "name": "X"}).status_code, 201)
        self.assertTrue(Course.objects.filter(code="X1").exists())

    def test_slots_cannot_be_changed_anonymously(self):
        self.assertEqual(self.client.get("/api/scheduling/slots/").status_code, 200)
        self.assertIn(self.client.post("/api/scheduling/slots/", {}).status_code, (401, 403))

    def test_import_data_endpoint_is_gone(self):
        self.assertEqual(self.client.post("/api/accounts/import-data/").status_code, 404)
