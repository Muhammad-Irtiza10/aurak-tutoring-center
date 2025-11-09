from rest_framework.decorators import api_view, action
from rest_framework.response import Response
from .models import AvailabilitySlot, Booking
from .queries import get_free_windows_for_slot, split_into_granularity
from rest_framework import viewsets, filters, permissions
from .serializers import AvailabilitySlotSerializer, BookingSerializer
from rest_framework import status as http_status
from django.core.mail import send_mail
from django.utils.timezone import now
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from accounts.models import User

class AvailabilitySlotViewSet(viewsets.ModelViewSet):
    queryset = AvailabilitySlot.objects.all()
    serializer_class = AvailabilitySlotSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['tutor', 'status']
    ordering_fields = ['start_at', 'end_at']
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        """Show only future slots that are open"""
        queryset = AvailabilitySlot.objects.filter(
            start_at__gte=now(),
            status='OPEN'
        )
        # Allow filtering by tutor
        tutor_id = self.request.query_params.get('tutor', None)
        if tutor_id:
            queryset = queryset.filter(tutor_id=tutor_id)
        return queryset

class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter, filters.SearchFilter]
    filterset_fields = ['status']
    search_fields = ['course__name']
    ordering_fields = ['start_at', 'end_at']
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Filter bookings based on user role"""
        user = self.request.user
        queryset = Booking.objects.select_related('student', 'tutor', 'course', 'slot')
        
        # Exclude cancelled bookings by default unless explicitly requested
        include_cancelled = self.request.query_params.get('include_cancelled', 'false').lower() == 'true'
        if not include_cancelled:
            queryset = queryset.exclude(status__startswith='CANCELED')
        
        # Check if user wants to see bookings as tutor (for tutors who are also students)
        as_role = self.request.query_params.get('as', None)
        
        if as_role == 'tutor' or user.role == 'TUTOR':
            return queryset.filter(tutor=user)
        else:
            return queryset.filter(student=user)

    def perform_create(self, serializer):
        """Auto-fill student and tutor from request data"""
        tutor_id = self.request.data.get('tutor')
        course_id = self.request.data.get('course')
        slot_id = self.request.data.get('slot')
        
        # Find tutor user
        try:
            tutor = User.objects.get(id=tutor_id, role='TUTOR')
        except User.DoesNotExist:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'tutor': 'Invalid tutor ID'})
        
        # Find or create slot if not provided
        if not slot_id:
            # Try to find an appropriate slot or create booking without slot validation
            # For now, we'll require slot_id
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'slot': 'Slot ID is required'})
        
        booking = serializer.save(
            student=self.request.user,
            tutor=tutor
        )
        
        # Send email notification
        try:
            send_mail(
                subject="New Booking Confirmed",
                message=f"You have booked a session from {booking.start_at} to {booking.end_at}.",
                from_email="noreply@aurak.tutoring",
                recipient_list=[booking.student.email, booking.tutor.email],
                fail_silently=True
            )
        except Exception:
            pass  # Don't fail if email doesn't send

    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel_booking(self, request, pk=None):
        """Cancel a booking"""
        booking = self.get_object()
        reason = request.data.get('cancel_reason', '')
        user = request.user

        if booking.status.startswith('CANCELED'):
            return Response(
                {'detail': 'Already canceled'}, 
                status=http_status.HTTP_400_BAD_REQUEST
            )

        if user == booking.student:
            # Student cancels: booking is cancelled but slot remains available
            booking.status = 'CANCELED_BY_STUDENT'
        elif user == booking.tutor:
            # Tutor cancels: booking is cancelled AND slot is closed
            booking.status = 'CANCELED_BY_TUTOR'
            # Mark the slot as CANCELED so it won't appear for other students
            if booking.slot:
                booking.slot.status = 'CANCELED'
                booking.slot.save()
        else:
            return Response(
                {'detail': 'Not allowed'}, 
                status=http_status.HTTP_403_FORBIDDEN
            )

        booking.cancel_reason = reason
        booking.save()
        return Response({'detail': 'Booking canceled successfully'})
    
    @action(detail=True, methods=['post'], url_path='confirm')
    def confirm_booking(self, request, pk=None):
        """Confirm a pending booking (tutor only)"""
        booking = self.get_object()
        
        if request.user != booking.tutor:
            return Response(
                {'detail': 'Only the tutor can confirm this booking'}, 
                status=http_status.HTTP_403_FORBIDDEN
            )
        
        if booking.status != 'CONFIRMED':
            booking.status = 'CONFIRMED'
            booking.save()
        
        return Response({
            'detail': 'Booking confirmed successfully',
            'booking': BookingSerializer(booking).data
        })
    
    @action(detail=True, methods=['post'], url_path='mark-completed')
    def mark_completed(self, request, pk=None):
        """Mark a booking as completed (for testing purposes)"""
        booking = self.get_object()
        
        # Only student or tutor of the booking can mark it as completed
        if request.user not in [booking.student, booking.tutor]:
            return Response(
                {'detail': 'Not allowed'}, 
                status=http_status.HTTP_403_FORBIDDEN
            )
        
        if booking.status.startswith('CANCELED'):
            return Response(
                {'detail': 'Cannot mark cancelled booking as completed'}, 
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        booking.status = 'COMPLETED'
        booking.save()
        
        return Response({
            'detail': 'Booking marked as completed',
            'booking': BookingSerializer(booking).data
        })

    @action(detail=False, methods=['get'], url_path='student-dashboard')
    def student_dashboard(self, request):
        """Get student's bookings organized by status"""
        student = request.user
        now_ = timezone.now()

        data = {
            "upcoming": BookingSerializer(
                Booking.objects.filter(student=student, start_at__gte=now_, status='CONFIRMED'),
                many=True
            ).data,
            "past": BookingSerializer(
                Booking.objects.filter(student=student, end_at__lt=now_),
                many=True
            ).data,
            "canceled": BookingSerializer(
                Booking.objects.filter(student=student, status__startswith='CANCELED'),
                many=True
            ).data
        }
        return Response(data)

    @action(detail=False, methods=['get'], url_path='tutor-dashboard')
    def tutor_dashboard(self, request):
        """Get tutor's upcoming bookings"""
        tutor = request.user
        upcoming = Booking.objects.filter(
            tutor=tutor,
            start_at__gte=timezone.now(),
            status='CONFIRMED'
        ).order_by('start_at')

        serializer = self.get_serializer(upcoming, many=True)
        return Response(serializer.data)


@api_view(['GET'])
def get_free_booking_options(request, slot_id):
    """Get available booking time options within a slot"""
    try:
        slot = AvailabilitySlot.objects.get(pk=slot_id, status='OPEN')
    except AvailabilitySlot.DoesNotExist:
        return Response({'error': 'Slot not found or not open'}, status=404)

    free_windows = get_free_windows_for_slot(slot)
    options = split_into_granularity(free_windows, slot.granularity_minutes)
    
    return Response({
        'slot_id': slot_id,
        'granularity': slot.granularity_minutes,
        'options': [
            {'start': s.isoformat(), 'end': e.isoformat()}
            for s, e in options
        ]
    })
