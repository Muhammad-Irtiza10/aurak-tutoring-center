from django.contrib import admin
from .models import AvailabilitySlot, Booking, WeeklyAvailability
admin.site.register(AvailabilitySlot)
admin.site.register(Booking)
admin.site.register(WeeklyAvailability)
