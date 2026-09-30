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
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_permissions(self):
        # Raw create/edit/delete is for admins only; tutors and managers use the block and custom-slot actions.
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [permissions.IsAdminUser()]
        return super().get_permissions()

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
    
    @action(detail=True, methods=['post'], url_path='block')
    def block_slot(self, request, pk=None):
        """Allow tutor to block/cancel their own availability slot before anyone books it"""
        slot = self.get_object()
        
        # Verify that the requesting user is the tutor who owns this slot
        if request.user != slot.tutor:
            return Response(
                {'error': 'You can only block your own availability slots'},
                status=http_status.HTTP_403_FORBIDDEN
            )
        
        # Check if slot has any bookings
        if Booking.objects.filter(slot=slot).exclude(status__startswith='CANCELED').exists():
            return Response(
                {'error': 'Cannot block a slot that already has active bookings'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        # Mark slot as CANCELED (blocked)
        slot.status = 'CANCELED'
        slot.save()
        
        # Send email notification to all managers
        try:
            managers = User.objects.filter(role='MANAGER')
            manager_emails = [m.email for m in managers if m.email]
            
            if manager_emails:
                tutor_name = f"{slot.tutor.first_name} {slot.tutor.last_name}"
                slot_date = slot.start_at.strftime('%A, %B %d, %Y')
                slot_time_start = slot.start_at.strftime('%I:%M %p')
                slot_time_end = slot.end_at.strftime('%I:%M %p')
                
                subject = f"Tutor Blocked Time Slot - {tutor_name}"
                message = f"""
Hello Manager,

A tutor has blocked an availability slot:

Tutor: {tutor_name}
Email: {slot.tutor.email}

Blocked Slot Details:
Date: {slot_date}
Time: {slot_time_start} - {slot_time_end}

This slot is no longer available for student bookings.

Best regards,
AURAK Tutoring Center System
                """
                
                send_mail(
                    subject,
                    message,
                    'noreply@aurak.edu',
                    manager_emails,
                    fail_silently=True
                )
        except Exception as e:
            # Don't fail the operation if email fails
            print(f"Failed to send email notification: {str(e)}")
        
        return Response(
            {'message': 'Availability slot blocked successfully'},
            status=http_status.HTTP_200_OK
        )
    
    @action(detail=False, methods=['post'], url_path='create-custom-slot', permission_classes=[permissions.IsAuthenticated])
    def create_custom_slot(self, request):
        """Allow manager to create a single custom availability slot for a specific tutor"""
        from accounts.models import User
        from datetime import datetime
        
        # Verify user is a manager
        if request.user.role != 'MANAGER':
            return Response(
                {'error': 'Only managers can create custom slots'},
                status=http_status.HTTP_403_FORBIDDEN
            )
        
        tutor_id = request.data.get('tutor_id')
        start_at = request.data.get('start_at')  # ISO format datetime string
        end_at = request.data.get('end_at')      # ISO format datetime string
        student_ids = request.data.get('student_ids', [])  # Optional: list of student IDs for pre-booking
        course_id = request.data.get('course_id')  # Optional: course ID for pre-booking
        
        # Validate required fields
        if not all([tutor_id, start_at, end_at]):
            return Response(
                {'error': 'tutor_id, start_at, and end_at are required'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        # If booking students, course is required
        if student_ids and not course_id:
            return Response(
                {'error': 'course_id is required when creating a booked slot with students'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        # Validate tutor exists and is a tutor
        try:
            tutor = User.objects.get(id=tutor_id, role='TUTOR')
        except User.DoesNotExist:
            return Response(
                {'error': 'Tutor not found'},
                status=http_status.HTTP_404_NOT_FOUND
            )
        
        # Parse datetime strings and make them timezone-aware
        try:
            # Parse the datetime strings (format: YYYY-MM-DDTHH:MM:SS)
            start_naive = datetime.fromisoformat(start_at)
            end_naive = datetime.fromisoformat(end_at)
            
            # Make them timezone-aware using Django's timezone utilities
            start_datetime = timezone.make_aware(start_naive)
            end_datetime = timezone.make_aware(end_naive)
        except (ValueError, AttributeError) as e:
            return Response(
                {'error': f'Invalid datetime format: {str(e)}. Use format YYYY-MM-DDTHH:MM:SS'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        # Validate times
        if start_datetime >= end_datetime:
            return Response(
                {'error': 'Start time must be before end time'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        if start_datetime < timezone.now():
            return Response(
                {'error': 'Cannot create slots in the past'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        # Check for ANY existing slots (including CANCELED ones) due to unique constraint
        # The database has a unique constraint on (tutor, start_at, end_at)
        existing_exact = AvailabilitySlot.objects.filter(
            tutor=tutor,
            start_at=start_datetime,
            end_at=end_datetime
        ).first()
        
        if existing_exact:
            if existing_exact.status == 'CANCELED':
                # Reactivate the canceled slot instead of creating a new one
                existing_exact.status = 'OPEN'
                existing_exact.save()
                
                serializer = self.get_serializer(existing_exact)
                return Response(
                    {
                        'message': f'Previously canceled slot reactivated successfully for {tutor.get_full_name()}',
                        'slot': serializer.data
                    },
                    status=http_status.HTTP_200_OK
                )
            else:
                return Response(
                    {'error': 'A slot with these exact times already exists and is active.'},
                    status=http_status.HTTP_400_BAD_REQUEST
                )
        
        # Check for overlapping OPEN slots (partial overlaps)
        overlapping = AvailabilitySlot.objects.filter(
            tutor=tutor,
            status='OPEN',
            start_at__lt=end_datetime,
            end_at__gt=start_datetime
        )
        
        if overlapping.exists():
            return Response(
                {'error': 'This time slot overlaps with an existing open availability slot'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        # Create the slot
        try:
            slot = AvailabilitySlot.objects.create(
                tutor=tutor,
                start_at=start_datetime,
                end_at=end_datetime,
                status='OPEN',
                granularity_minutes=15
            )
        except Exception as e:
            return Response(
                {'error': f'Failed to create slot: {str(e)}'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        # If student(s) provided, create booking(s)
        created_bookings = []
        if student_ids and course_id:
            from catalog.models import Course
            
            # Validate course exists
            try:
                course = Course.objects.get(id=course_id)
            except Course.DoesNotExist:
                # Clean up the slot if course not found
                slot.delete()
                return Response(
                    {'error': 'Course not found'},
                    status=http_status.HTTP_404_NOT_FOUND
                )
            
            # Validate all students exist and get the main student (first one)
            students = []
            for student_id in student_ids:
                try:
                    student = User.objects.get(id=student_id, role='STUDENT')
                    students.append(student)
                except User.DoesNotExist:
                    # Clean up the slot if student not found
                    slot.delete()
                    return Response(
                        {'error': f'Student with ID {student_id} not found'},
                        status=http_status.HTTP_404_NOT_FOUND
                    )
            
            if not students:
                slot.delete()
                return Response(
                    {'error': 'At least one valid student is required for booking'},
                    status=http_status.HTTP_400_BAD_REQUEST
                )
            
            # Main student is the first one
            main_student = students[0]
            additional_students = [s.email for s in students[1:]] if len(students) > 1 else []
            
            # Create the booking
            try:
                booking = Booking.objects.create(
                    student=main_student,
                    tutor=tutor,
                    course=course,
                    slot=slot,
                    start_at=start_datetime,
                    end_at=end_datetime,
                    status='CONFIRMED',
                    additional_students=additional_students
                )
                created_bookings.append(booking)
            except Exception as e:
                # Clean up the slot if booking fails
                slot.delete()
                return Response(
                    {'error': f'Failed to create booking: {str(e)}'},
                    status=http_status.HTTP_400_BAD_REQUEST
                )
        
        serializer = self.get_serializer(slot)
        
        if created_bookings:
            student_names = ', '.join([s.get_full_name() for s in students])
            return Response(
                {
                    'message': f'Booked slot created successfully for {tutor.get_full_name()} with {student_names}',
                    'slot': serializer.data,
                    'booking_created': True
                },
                status=http_status.HTTP_201_CREATED
            )
        else:
            return Response(
                {
                    'message': f'Open slot created successfully for {tutor.get_full_name()}',
                    'slot': serializer.data,
                    'booking_created': False
                },
                status=http_status.HTTP_201_CREATED
            )

class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter, filters.SearchFilter]
    filterset_fields = ['status']
    search_fields = ['course__name']
    ordering_fields = ['start_at', 'end_at']
    permission_classes = [permissions.IsAuthenticated]
    # Bookings change only through the cancel/confirm/mark-completed actions, never by direct edit or delete.
    http_method_names = ['get', 'post', 'head', 'options']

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
        
        from rest_framework.exceptions import ValidationError

        if not slot_id:
            raise ValidationError({'slot': 'Slot ID is required'})

        # The tutor always comes from the slot, so a booking can't be attached to someone else's slot
        slot = serializer.validated_data['slot']
        tutor = slot.tutor
        if tutor_id and str(tutor_id) != str(tutor.id):
            raise ValidationError({'tutor': 'This slot belongs to a different tutor'})

        # Get course for email
        from catalog.models import Course
        try:
            course = Course.objects.get(id=course_id)
        except Course.DoesNotExist:
            raise ValidationError({'course': 'Invalid course ID'})

        # Create main booking
        booking = serializer.save(
            student=self.request.user,
            tutor=tutor,
            status='CONFIRMED',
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
            
            # Send email notification to all managers when tutor cancels
            try:
                managers = User.objects.filter(role='MANAGER')
                manager_emails = [m.email for m in managers if m.email]
                
                if manager_emails:
                    tutor_name = f"{booking.tutor.first_name} {booking.tutor.last_name}"
                    student_name = f"{booking.student.first_name} {booking.student.last_name}"
                    course_name = booking.course.name if booking.course else 'N/A'
                    booking_date = booking.start_at.strftime('%A, %B %d, %Y')
                    booking_time_start = booking.start_at.strftime('%I:%M %p')
                    booking_time_end = booking.end_at.strftime('%I:%M %p')
                    
                    subject = f"Tutor Cancelled Booking - {tutor_name}"
                    message = f"""
Hello Manager,

A tutor has cancelled a student booking:

Tutor: {tutor_name}
Tutor Email: {booking.tutor.email}

Cancelled Booking Details:
Student: {student_name}
Student Email: {booking.student.email}
Course: {course_name}
Date: {booking_date}
Time: {booking_time_start} - {booking_time_end}

Cancellation Reason: {reason if reason else 'No reason provided'}

The time slot has been blocked and is no longer available for other students.

Best regards,
AURAK Tutoring Center System
                    """
                    
                    send_mail(
                        subject,
                        message,
                        'noreply@aurak.edu',
                        manager_emails,
                        fail_silently=True
                    )
            except Exception as e:
                # Don't fail the operation if email fails
                print(f"Failed to send email notification: {str(e)}")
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
        """Mark a booking as completed with actual duration"""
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
        
        # Actual duration feeds tutor-hours reporting, so only the tutor may set it
        actual_duration = request.data.get('actual_duration_minutes')
        if actual_duration is not None and request.user != booking.tutor:
            return Response(
                {'detail': 'Only the tutor can record the session duration'},
                status=http_status.HTTP_403_FORBIDDEN
            )
        if actual_duration is not None:
            try:
                actual_duration = int(actual_duration)
                if actual_duration < 5 or actual_duration > 60:
                    return Response(
                        {'detail': 'Duration must be between 5 and 60 minutes'}, 
                        status=http_status.HTTP_400_BAD_REQUEST
                    )
                booking.actual_duration_minutes = actual_duration
            except (ValueError, TypeError):
                return Response(
                    {'detail': 'Invalid duration value'}, 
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

@api_view(['POST'])
@permission_classes([AllowAny])
def run_session_reminders(request):
    """Lets an external scheduler (e.g. cron-job.org) run the 1-hour reminder job; Render's free plan has no cron."""
    import io
    import secrets
    from django.conf import settings
    from django.core.management import call_command

    expected = getattr(settings, 'CRON_SECRET', '')
    supplied = request.headers.get('X-Cron-Secret', '')
    if not expected or not secrets.compare_digest(supplied, expected):
        return Response({'detail': 'Not found.'}, status=http_status.HTTP_404_NOT_FOUND)

    output = io.StringIO()
    call_command('send_session_reminders', stdout=output)
    return Response({'detail': output.getvalue().strip().splitlines()[-1] if output.getvalue().strip() else 'done'})
