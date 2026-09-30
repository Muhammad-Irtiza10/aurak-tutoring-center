from rest_framework import serializers
from .models import AvailabilitySlot, Booking
from django.utils.timezone import now
from django.utils import timezone

class AvailabilitySlotSerializer(serializers.ModelSerializer):
    tutor_name = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    
    class Meta:
        model = AvailabilitySlot
        fields = ['id', 'tutor', 'tutor_name', 'start_at', 'end_at', 'status', 'granularity_minutes', 'courses']
    
    def get_tutor_name(self, obj):
        if obj.tutor:
            return f"{obj.tutor.first_name} {obj.tutor.last_name}".strip() or obj.tutor.username
        return "Unknown"
    
    def get_courses(self, obj):
        # Get courses the tutor teaches
        from catalog.models import Teaches
        teaches = Teaches.objects.filter(tutor=obj.tutor).select_related('course')
        return [teach.course.name for teach in teaches]

class BookingSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    tutor_name = serializers.SerializerMethodField()
    tutor_id = serializers.IntegerField(source='tutor.id', read_only=True)  # Add tutor ID for reading
    subject = serializers.CharField(source='course.name', read_only=True)
    
    class Meta:
        model = Booking
        fields = [
            'id', 'student', 'student_name', 'tutor_id', 'tutor_name', 
            'course', 'subject', 'slot', 'start_at', 'end_at', 
            'status', 'cancel_reason', 'created_at', 'additional_students'
        ]
        read_only_fields = ['student', 'student_name', 'tutor_id', 'tutor_name', 'subject', 'created_at', 'status', 'cancel_reason']
    
    def get_student_name(self, obj):
        if obj.student:
            return f"{obj.student.first_name} {obj.student.last_name}".strip() or obj.student.username
        return "Unknown"
    
    def get_tutor_name(self, obj):
        if obj.tutor:
            return f"{obj.tutor.first_name} {obj.tutor.last_name}".strip() or obj.tutor.username
        return "Unknown"

    def validate(self, data):
        slot = data.get('slot')
        start = data.get('start_at')
        end = data.get('end_at')

        if start and start <= timezone.now():
            raise serializers.ValidationError("Booking must be in the future.")

        if slot and not self.instance:
            if slot.status != 'OPEN':
                raise serializers.ValidationError("This slot is no longer available.")
            if start and end and (start < slot.start_at or end > slot.end_at or end <= start):
                raise serializers.ValidationError("The booking time must fall within the selected slot.")

        if slot and start and end:
            overlapping = Booking.objects.filter(
                slot=slot,
                start_at__lt=end,
                end_at__gt=start,
            ).exclude(status__startswith='CANCELED')  # Exclude cancelled bookings
            
            if self.instance:
                overlapping = overlapping.exclude(pk=self.instance.pk)

            if overlapping.exists():
                raise serializers.ValidationError("This booking overlaps with an existing one.")

        return data