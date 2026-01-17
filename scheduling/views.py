from rest_framework.decorators import api_view, action, permission_classes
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
from rest_framework.permissions import AllowAny
from scheduling.models import Booking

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
        additional_students = self.request.data.get('additional_students', [])
        
        # Find tutor user
        try:
            tutor = User.objects.get(id=tutor_id, role='TUTOR')
        except User.DoesNotExist:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'tutor': 'Invalid tutor ID'})
        
        # Find or create slot if not provided
        if not slot_id:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'slot': 'Slot ID is required'})
        
        # Get course for email
        from catalog.models import Course
        try:
            course = Course.objects.get(id=course_id)
        except Course.DoesNotExist:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'course': 'Invalid course ID'})
        
        # Create main booking
        booking = serializer.save(
            student=self.request.user,
            tutor=tutor
        )
        
        # Create bookings for additional students
        if additional_students:
            for email in additional_students:
                try:
                    student_user = User.objects.get(email=email, role='STUDENT')
                    Booking.objects.create(
                        student=student_user,
                        tutor=tutor,
                        course=course,
                        slot=booking.slot,
                        start_at=booking.start_at,
                        end_at=booking.end_at,
                        notes=f"Group session booked by {self.request.user.email}. " + self.request.data.get('notes', ''),
                        status='CONFIRMED'
                    )
                except User.DoesNotExist:
                    pass  # Skip invalid emails
        
        # Send email notifications
        student_emails = [self.request.user.email]
        all_student_names = [f"{self.request.user.first_name} {self.request.user.last_name}"]
        
        # Collect additional student users (not just emails)
        additional_student_users = []
        if additional_students:
            for email in additional_students:
                try:
                    student_user = User.objects.get(email=email, role='STUDENT')
                    student_emails.append(email)
                    all_student_names.append(f"{student_user.first_name} {student_user.last_name}")
                    additional_student_users.append(student_user)
                except User.DoesNotExist:
                    pass  # Skip invalid emails

        # Build group members text
        group_members_text = ""
        if additional_student_users:
            member_names = [f"{u.first_name} {u.last_name}" for u in additional_student_users]
            group_members_text = f"\n\nGroup members: {', '.join(member_names)}"

        try:
            # Email to each student individually
            for student_email in student_emails:
                send_mail(
                    subject=f'Booking Confirmed - {course.name}',
                    message=f'''Your tutoring session has been confirmed!

Tutor: {tutor.first_name} {tutor.last_name}
Course: {course.name}
Date & Time: {booking.start_at.strftime('%B %d, %Y at %I:%M %p')} - {booking.end_at.strftime('%I:%M %p')}
Duration: {int((booking.end_at - booking.start_at).total_seconds() / 60)} minutes

Notes: {self.request.data.get('notes', 'N/A')}{group_members_text}

See you there!
AURAK Tutoring Center
                    ''',
                    from_email="noreply@aurak.tutoring",
                    recipient_list=[student_email],
                    fail_silently=True,
                )
            
            # Email to tutor
            send_mail(
                subject=f'New Booking - {course.name}',
                message=f'''You have a new tutoring session booked!

Student(s): {', '.join(all_student_names)}
Course: {course.name}
Date & Time: {booking.start_at.strftime('%B %d, %Y at %I:%M %p')} - {booking.end_at.strftime('%I:%M %p')}
Duration: {int((booking.end_at - booking.start_at).total_seconds() / 60)} minutes

Notes: {self.request.data.get('notes', 'N/A')}

AURAK Tutoring Center
                ''',
                from_email="noreply@aurak.tutoring",
                recipient_list=[tutor.email],
                fail_silently=True,
            )
        except Exception as e:
            print(f"Email error: {e}")  # Log but don't fail
            pass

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