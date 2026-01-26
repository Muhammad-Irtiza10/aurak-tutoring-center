# scheduling/models.py
from django.db import models
from django.conf import settings
from catalog.models import Course
from django.db.models import Q, F

DAYS_OF_WEEK = [
    ('MON', 'Monday'),
    ('TUE', 'Tuesday'),
    ('WED', 'Wednesday'),
    ('THU', 'Thursday'),
]

class WeeklyAvailability(models.Model):
    tutor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        limit_choices_to={'role': 'TUTOR'}
    )
    day_of_week = models.CharField(max_length=3, choices=DAYS_OF_WEEK)
    start_time = models.TimeField()  # e.g. 12:00
    end_time = models.TimeField()    # e.g. 13:00

    def __str__(self):
        return f"{self.tutor} - {self.get_day_of_week_display()} {self.start_time}-{self.end_time}"

class AvailabilitySlot(models.Model):
    STATUS = [('OPEN','Open'),('CANCELED','Canceled')]
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, limit_choices_to={'role':'TUTOR'})
    start_at = models.DateTimeField()
    end_at = models.DateTimeField()
    status = models.CharField(max_length=10, choices=STATUS, default='OPEN')
    granularity_minutes = models.PositiveSmallIntegerField(default=15)  # NEW: booking step
    class Meta:
        unique_together = ('tutor','start_at','end_at')

class Booking(models.Model):
    STATUS = [
        ('CONFIRMED','Confirmed'),
        ('COMPLETED','Completed'),
        ('CANCELED_BY_STUDENT','Canceled by student'),
        ('CANCELED_BY_TUTOR','Canceled by tutor'),
    ]
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='bookings', limit_choices_to={'role':'STUDENT'})
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='tutor_bookings', limit_choices_to={'role':'TUTOR'})
    course = models.ForeignKey(Course, on_delete=models.PROTECT)
    slot = models.ForeignKey(AvailabilitySlot, on_delete=models.PROTECT)

    # NEW: sub-interval within the slot
    start_at = models.DateTimeField()
    end_at   = models.DateTimeField()

    status = models.CharField(max_length=24, choices=STATUS, default='CONFIRMED')
    cancel_reason = models.TextField(blank=True)
    additional_students = models.JSONField(default=list, blank=True, help_text="List of additional student email addresses")
    reminder_sent = models.BooleanField(default=False, help_text="Whether 1-hour reminder email was sent")
    actual_duration_minutes = models.PositiveIntegerField(null=True, blank=True, help_text="Actual session duration in minutes (tutor-reported)")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                check=Q(end_at__gt=F('start_at')),
                name='valid_booking_duration'
            ),
            #models.ExclusionConstraint(
              #  name="prevent_overlapping_bookings",
               # expressions=[
                #    ('slot', '='), 
                #    ('start_at', 'OVERLAPS'),
                #    ('end_at', 'OVERLAPS')
                #],
            #)
        ]
