from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Course
from scheduling.models import AvailabilitySlot, Booking


class StatsEndpointTests(TestCase):
    def setUp(self):
        self.student = User.objects.create_user(username="s1", email="s1@example.com", password="pw", role="STUDENT")
        self.tutor = User.objects.create_user(username="t1", email="t1@example.com", password="pw", role="TUTOR")
        self.calc = Course.objects.create(code="MTH101", name="Calculus I")
        self.phys = Course.objects.create(code="PHY101", name="Physics I")

    def book(self, course, hours_from_now, status="CONFIRMED"):
        start = timezone.now() + timedelta(hours=hours_from_now)
        end = start + timedelta(hours=1)
        slot = AvailabilitySlot.objects.create(tutor=self.tutor, start_at=start, end_at=end)
        return Booking.objects.create(
            student=self.student, tutor=self.tutor, course=course, slot=slot,
            start_at=start, end_at=end, status=status,
        )

    def test_stats_keeps_existing_fields_and_adds_activity(self):
        self.book(self.calc, -2)
        self.book(self.calc, -24 * 3, "COMPLETED")
        self.book(self.phys, -24 * 20)
        self.book(self.phys, 5)
        self.book(self.calc, -3, "CANCELED_BY_STUDENT")

        data = APIClient().get("/api/catalog/stats/").json()

        self.assertEqual(data["tutors"], 1)
        self.assertEqual(data["sessions"], 3)
        self.assertEqual(data["subjects"], 2)
        self.assertEqual(data["recent"], {"day": 1, "week": 2, "month": 3})
        self.assertEqual(len(data["daily"]), 14)
        self.assertEqual(sum(d["count"] for d in data["daily"]), 2)
        self.assertEqual(
            data["top_courses"],
            [
                {"code": "MTH101", "name": "Calculus I", "sessions": 2},
                {"code": "PHY101", "name": "Physics I", "sessions": 2},
            ],
        )
