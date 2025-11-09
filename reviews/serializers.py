from rest_framework import serializers
from .models import Review
from scheduling.models import Booking

class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Review
        fields = ['id', 'booking', 'tutor', 'rating', 'comment', 'reviewer_name', 'created_at']
        read_only_fields = ['created_at', 'reviewer_name']
    
    def get_reviewer_name(self, obj):
        """Get the name of the student who left the review"""
        try:
            student = obj.booking.student
            return f"{student.first_name} {student.last_name}".strip() or student.username
        except:
            return "Anonymous"
    
    def validate(self, data):
        """Validate that the booking can be reviewed"""
        booking = data.get('booking')
        request = self.context.get('request')
        
        # Check if booking exists and is completed
        try:
            booking_obj = Booking.objects.get(id=booking.id if hasattr(booking, 'id') else booking)
        except Booking.DoesNotExist:
            raise serializers.ValidationError({'booking': 'Booking not found'})
        
        if booking_obj.status != 'COMPLETED':
            raise serializers.ValidationError({'booking': 'Can only review completed sessions'})
        
        # Check if student is the one who booked the session
        if request and request.user != booking_obj.student:
            raise serializers.ValidationError({'booking': 'You can only review your own bookings'})
        
        # Check if review already exists (for create operations only)
        if not self.instance:
            if Review.objects.filter(booking=booking).exists():
                raise serializers.ValidationError({'booking': 'You may have already reviewed this session'})
        
        return data
