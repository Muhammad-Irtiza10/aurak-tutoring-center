from rest_framework import serializers
from .models import AvailabilitySlot, Booking
from django.utils.timezone import now
from django.utils import timezone

class AvailabilitySlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvailabilitySlot
        fields = ['id', 'tutor', 'start_at', 'end_at', 'status', 'granularity_minutes']

class BookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = ['id', 'student', 'slot', 'course', 'start_at', 'end_at', 'status', 'cancel_reason']

    def validate(self, data):
        slot = data['slot']
        start = data['start_at']
        end = data['end_at']

        if start <= timezone.now():
            raise serializers.ValidationError("Booking must be in the future.")

        overlapping = Booking.objects.filter(
            slot=slot,
            start_at__lt=end,
            end_at__gt=start,
        )
        if self.instance:
            overlapping = overlapping.exclude(pk=self.instance.pk)

        if overlapping.exists():
            raise serializers.ValidationError("This booking overlaps with an existing one.")

        return data