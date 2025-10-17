from django.db import models
from django.conf import settings
from scheduling.models import Booking

class Review(models.Model):
    booking = models.OneToOneField(Booking, on_delete=models.PROTECT)
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, limit_choices_to={'role':'TUTOR'})
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
