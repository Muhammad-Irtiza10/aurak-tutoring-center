from datetime import timedelta

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import ChangeRequest, PendingRegistration, User
from catalog.models import Course
from reviews.models import Review
from scheduling.models import AvailabilitySlot, Booking

STRONG = "Zq8!vRt2#pLm"


class SecurityTestCase(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()


class RegistrationSecurityTests(SecurityTestCase):
    student_payload = {
        "username": "newstudent", "email": "new@example.com", "password": STRONG, "password2": STRONG,
        "first_name": "New", "last_name": "Student", "major": "CS", "student_id": "2026000001",
    }
    tutor_payload = {
        "username": "newtutor", "email": "tutor@example.com", "password": STRONG, "password2": STRONG,
        "first_name": "New", "last_name": "Tutor", "bio": "I teach", "experience_years": 2,
    }

    def test_legacy_register_cannot_create_a_manager(self):
        response = self.client.post("/api/accounts/register/", {
            "username": "evil", "email": "evil@example.com", "password": STRONG, "password2": STRONG,
            "first_name": "E", "last_name": "V", "role": "MANAGER",
        }, format="json")
        self.assertEqual(response.status_code, 404)
        self.assertFalse(User.objects.filter(role="MANAGER").exists())

    def test_pending_registration_never_stores_raw_password(self):
        self.client.post("/api/accounts/register/student/", self.student_payload, format="json")
        pending = PendingRegistration.objects.get(email="new@example.com")
        self.assertNotEqual(pending.registration_data["password"], STRONG)
        self.assertTrue(pending.registration_data["password"].startswith("pbkdf2_"))

    def test_correct_otp_creates_student_who_can_log_in(self):
        self.client.post("/api/accounts/register/student/", self.student_payload, format="json")
        otp = PendingRegistration.objects.get(email="new@example.com").otp
        response = self.client.post("/api/accounts/verify-otp/student/", {"email": "new@example.com", "otp": otp}, format="json")
        self.assertEqual(response.status_code, 201)
        login = self.client.post("/api/accounts/login/", {"email": "new@example.com", "password": STRONG}, format="json")
        self.assertEqual(login.status_code, 200)

    def test_too_many_wrong_otps_discard_the_registration(self):
        self.client.post("/api/accounts/register/student/", self.student_payload, format="json")
        real = PendingRegistration.objects.get(email="new@example.com").otp
        wrong = "000000" if real != "000000" else "111111"
        for _ in range(5):
            self.client.post("/api/accounts/verify-otp/student/", {"email": "new@example.com", "otp": wrong}, format="json")
        self.assertFalse(PendingRegistration.objects.filter(email="new@example.com").exists())
        response = self.client.post("/api/accounts/verify-otp/student/", {"email": "new@example.com", "otp": real}, format="json")
        self.assertEqual(response.status_code, 404)
        self.assertFalse(User.objects.filter(email="new@example.com").exists())

    def test_tutor_password_is_hidden_from_managers_and_works_after_approval(self):
        manager = User.objects.create_user(username="m", email="m@example.com", password="pw", role="MANAGER")
        self.client.post("/api/accounts/register/tutor/", self.tutor_payload, format="json")
        otp = PendingRegistration.objects.get(email="tutor@example.com").otp
        self.client.post("/api/accounts/verify-otp/tutor/", {"email": "tutor@example.com", "otp": otp}, format="json")

        change = ChangeRequest.objects.get(change_type="TUTOR_REGISTRATION")
        self.assertNotEqual(change.new_data["password"], STRONG)

        self.client.force_authenticate(manager)
        listed = self.client.get("/api/accounts/manager/pending-requests/").json()["requests"][0]
        self.assertNotIn("password", listed["new_data"])

        self.assertEqual(self.client.post(f"/api/accounts/manager/approve/{change.id}/").status_code, 200)
        change.refresh_from_db()
        self.assertNotIn("password", change.new_data)
        self.client.force_authenticate(None)
        login = self.client.post("/api/accounts/login/", {"email": "tutor@example.com", "password": STRONG}, format="json")
        self.assertEqual(login.status_code, 200)

    def test_old_plaintext_tutor_request_still_approves(self):
        manager = User.objects.create_user(username="m", email="m@example.com", password="pw", role="MANAGER")
        change = ChangeRequest.objects.create(change_type="TUTOR_REGISTRATION", old_data={}, new_data={
            "username": "old", "email": "old@example.com", "password": STRONG,
            "first_name": "Old", "last_name": "Tutor", "bio": "b", "experience_years": 1,
        })
        self.client.force_authenticate(manager)
        self.assertEqual(self.client.post(f"/api/accounts/manager/approve/{change.id}/").status_code, 200)
        self.assertTrue(User.objects.get(email="old@example.com").check_password(STRONG))


class LoginAndResetSecurityTests(SecurityTestCase):
    def test_login_is_rate_limited_per_ip(self):
        User.objects.create_user(username="u", email="u@example.com", password=STRONG, role="STUDENT")
        codes = [
            self.client.post("/api/accounts/login/", {"email": "u@example.com", "password": "wrong"}, format="json").status_code
            for _ in range(11)
        ]
        self.assertEqual(codes[:10], [401] * 10)
        self.assertEqual(codes[10], 429)

    def test_forged_forwarded_for_header_does_not_bypass_limit(self):
        codes = [
            self.client.post("/api/accounts/login/", {"email": "x@example.com", "password": "x"}, format="json",
                             HTTP_X_FORWARDED_FOR=f"10.0.0.{i}, 203.0.113.9").status_code
            for i in range(11)
        ]
        self.assertEqual(codes[10], 429)

    def test_limit_holds_behind_cloudflare_with_rotating_edge_ips(self):
        from django.test import override_settings

        with override_settings(CLIENT_IP_HEADER="HTTP_CF_CONNECTING_IP"):
            codes = [
                self.client.post("/api/accounts/login/", {"email": "x@example.com", "password": "x"}, format="json",
                                 HTTP_X_FORWARDED_FOR=f"198.51.100.20, 172.64.0.{i}",
                                 HTTP_CF_CONNECTING_IP="198.51.100.20").status_code
                for i in range(11)
            ]
        self.assertEqual(codes[:10], [401] * 10)
        self.assertEqual(codes[10], 429)

    def test_cloudflare_header_ignored_when_not_configured(self):
        codes = [
            self.client.post("/api/accounts/login/", {"email": "x@example.com", "password": "x"}, format="json",
                             HTTP_CF_CONNECTING_IP=f"10.1.1.{i}").status_code
            for i in range(11)
        ]
        self.assertEqual(codes[10], 429)

    def test_reset_rejects_weak_password(self):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        user = User.objects.create_user(username="u", email="u@example.com", password=STRONG, role="STUDENT")
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        response = self.client.post("/api/accounts/reset-password/", {"uid": uid, "token": token, "new_password": "password1"}, format="json")
        self.assertEqual(response.status_code, 400)
        user.refresh_from_db()
        self.assertTrue(user.check_password(STRONG))


class BookingReviewSlotSecurityTests(SecurityTestCase):
    def setUp(self):
        super().setUp()
        self.student = User.objects.create_user(username="s", email="s@example.com", password="pw", role="STUDENT")
        self.other_student = User.objects.create_user(username="s2", email="s2@example.com", password="pw", role="STUDENT")
        self.tutor = User.objects.create_user(username="t", email="t@example.com", password="pw", role="TUTOR")
        self.other_tutor = User.objects.create_user(username="t2", email="t2@example.com", password="pw", role="TUTOR")
        self.course = Course.objects.create(code="MTH101", name="Calculus I")
        start = (timezone.now() + timedelta(days=2)).replace(minute=0, second=0, microsecond=0)
        self.slot = AvailabilitySlot.objects.create(tutor=self.tutor, start_at=start, end_at=start + timedelta(hours=1))

    def book(self, **overrides):
        body = {
            "tutor": self.tutor.id, "course": self.course.id, "slot": self.slot.id,
            "start_at": self.slot.start_at.isoformat(), "end_at": (self.slot.start_at + timedelta(minutes=30)).isoformat(),
        }
        body.update(overrides)
        self.client.force_authenticate(self.student)
        return self.client.post("/api/scheduling/bookings/", body, format="json")

    def test_normal_booking_still_works(self):
        response = self.book()
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(Booking.objects.get().status, "CONFIRMED")

    def test_cannot_create_booking_already_completed(self):
        self.assertEqual(self.book(status="COMPLETED").status_code, 201)
        self.assertEqual(Booking.objects.get().status, "CONFIRMED")

    def test_cannot_attach_booking_to_a_different_tutor(self):
        self.assertEqual(self.book(tutor=self.other_tutor.id).status_code, 400)
        self.assertFalse(Booking.objects.exists())

    def test_booking_must_fit_inside_the_slot(self):
        late = (self.slot.end_at + timedelta(minutes=30)).isoformat()
        self.assertEqual(self.book(end_at=late).status_code, 400)

    def test_bookings_cannot_be_edited_or_deleted_directly(self):
        self.book()
        booking = Booking.objects.get()
        url = f"/api/scheduling/bookings/{booking.id}/"
        self.assertEqual(self.client.patch(url, {"status": "COMPLETED"}, format="json").status_code, 405)
        self.assertEqual(self.client.delete(url).status_code, 405)

    def test_only_tutor_can_record_duration(self):
        self.book()
        booking = Booking.objects.get()
        url = f"/api/scheduling/bookings/{booking.id}/mark-completed/"
        self.assertEqual(self.client.post(url, {"actual_duration_minutes": 60}, format="json").status_code, 403)
        self.client.force_authenticate(self.tutor)
        self.assertEqual(self.client.post(url, {"actual_duration_minutes": 45}, format="json").status_code, 200)

    def test_reviews_follow_the_booking_tutor_and_cannot_be_edited(self):
        self.book()
        booking = Booking.objects.get()
        Booking.objects.filter(pk=booking.pk).update(status="COMPLETED")
        response = self.client.post("/api/reviews/reviews/", {
            "booking": booking.id, "tutor": self.other_tutor.id, "rating": 1, "comment": "x",
        }, format="json")
        self.assertEqual(response.status_code, 201, response.content)
        review = Review.objects.get()
        self.assertEqual(review.tutor_id, self.tutor.id)

        self.client.force_authenticate(self.other_student)
        url = f"/api/reviews/reviews/{review.id}/"
        self.assertEqual(self.client.patch(url, {"rating": 5}, format="json").status_code, 405)
        self.assertEqual(self.client.delete(url).status_code, 405)

    def test_students_cannot_create_or_delete_slots(self):
        self.client.force_authenticate(self.student)
        created = self.client.post("/api/scheduling/slots/", {
            "tutor": self.tutor.id, "start_at": self.slot.start_at.isoformat(), "end_at": self.slot.end_at.isoformat(),
        }, format="json")
        self.assertEqual(created.status_code, 403)
        self.assertEqual(self.client.delete(f"/api/scheduling/slots/{self.slot.id}/").status_code, 403)
        self.assertTrue(AvailabilitySlot.objects.filter(pk=self.slot.pk).exists())


class PublishedPasswordAndAdminTests(SecurityTestCase):
    def test_accounts_with_published_passwords_are_locked(self):
        from django.core.management import call_command

        leaked = User.objects.create_user(username="old", email="old@example.com", password="password123", role="TUTOR")
        safe = User.objects.create_user(username="safe", email="safe@example.com", password=STRONG, role="STUDENT")
        call_command("lock_default_passwords", verbosity=0, stdout=__import__("io").StringIO())

        leaked.refresh_from_db()
        safe.refresh_from_db()
        self.assertFalse(leaked.has_usable_password())
        self.assertTrue(safe.check_password(STRONG))
        denied = self.client.post("/api/accounts/login/", {"email": "old@example.com", "password": "password123"}, format="json")
        self.assertEqual(denied.status_code, 401)
        allowed = self.client.post("/api/accounts/login/", {"email": "safe@example.com", "password": STRONG}, format="json")
        self.assertEqual(allowed.status_code, 200)

    def test_admin_login_is_rate_limited(self):
        from django.test import Client

        browser = Client()
        codes = [browser.post("/admin/login/", {"username": "admin", "password": "wrong"}).status_code for _ in range(11)]
        self.assertEqual(codes[:10], [200] * 10)
        self.assertEqual(codes[10], 429)

    def test_admin_login_still_works(self):
        from django.test import Client

        User.objects.create_superuser(username="boss", email="boss@example.com", password=STRONG, role="ADMIN")
        browser = Client()
        response = browser.post("/admin/login/?next=/admin/", {"username": "boss", "password": STRONG})
        self.assertEqual(response.status_code, 302)
        self.assertEqual(browser.get("/admin/").status_code, 200)


class UploadSecurityTests(SecurityTestCase):
    def test_non_image_disguised_as_png_is_rejected(self):
        user = User.objects.create_user(username="s", email="s@example.com", password="pw", role="STUDENT")
        self.client.force_authenticate(user)
        fake = SimpleUploadedFile("evil.png", b"<script>alert(1)</script>", content_type="image/png")
        response = self.client.post("/api/accounts/upload-profile-picture/", {"photo": fake})
        self.assertEqual(response.status_code, 400)


class ReminderTriggerTests(SecurityTestCase):
    def setUp(self):
        super().setUp()
        student = User.objects.create_user(username="s", email="s@example.com", password="pw", role="STUDENT", first_name="Sara")
        tutor = User.objects.create_user(username="t", email="t@example.com", password="pw", role="TUTOR", first_name="Omar")
        course = Course.objects.create(code="MTH101", name="Calculus I")
        start = timezone.now() + timedelta(minutes=60)
        slot = AvailabilitySlot.objects.create(tutor=tutor, start_at=start, end_at=start + timedelta(hours=1))
        self.booking = Booking.objects.create(student=student, tutor=tutor, course=course, slot=slot,
                                              start_at=start, end_at=start + timedelta(minutes=30), status="CONFIRMED")

    def test_trigger_is_hidden_without_the_secret(self):
        from django.test import override_settings

        self.assertEqual(self.client.post("/api/scheduling/run-reminders/").status_code, 404)
        with override_settings(CRON_SECRET="s3cret-value"):
            wrong = self.client.post("/api/scheduling/run-reminders/", HTTP_X_CRON_SECRET="guess")
            self.assertEqual(wrong.status_code, 404)
        self.booking.refresh_from_db()
        self.assertFalse(self.booking.reminder_sent)

    def test_trigger_sends_reminders_once(self):
        from django.core import mail
        from django.test import override_settings

        with override_settings(CRON_SECRET="s3cret-value"):
            first = self.client.post("/api/scheduling/run-reminders/", HTTP_X_CRON_SECRET="s3cret-value")
            sent_first = len(mail.outbox)
            second = self.client.post("/api/scheduling/run-reminders/", HTTP_X_CRON_SECRET="s3cret-value")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.booking.refresh_from_db()
        self.assertTrue(self.booking.reminder_sent)
        self.assertGreaterEqual(sent_first, 2)
        self.assertEqual(len(mail.outbox), sent_first)
