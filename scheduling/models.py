from django.db import models
from django.conf import settings
from catalog.models import Course

class AvailabilitySlot(models.Model):
    STATUS = [('OPEN','Open'),('CANCELED','Canceled')]
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, limit_choices_to={'role':'TUTOR'})
    start_at = models.DateTimeField()
    end_at = models.DateTimeField()
    status = models.CharField(max_length=10, choices=STATUS, default='OPEN')
    class Meta: unique_together = ('tutor','start_at','end_at')

class Meta:
    constraints = [
        models.UniqueConstraint(
            fields=['slot'],
            condition=models.Q(status='CONFIRMED'),
            name='unique_confirmed_booking_per_slot',
        ),
    ]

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
    status = models.CharField(max_length=24, choices=STATUS, default='CONFIRMED')
    cancel_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
