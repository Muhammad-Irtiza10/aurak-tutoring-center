from time import timezone
from rest_framework.decorators import api_view , action
from rest_framework.response import Response
from .models import AvailabilitySlot, Booking
from .queries import get_free_windows_for_slot, split_into_granularity
from rest_framework import viewsets, filters
from .serializers import AvailabilitySlotSerializer, BookingSerializer
from rest_framework import status as http_status
from django.core.mail import send_mail
from django.utils.timezone import now

class AvailabilitySlotViewSet(viewsets.ModelViewSet):
    queryset = AvailabilitySlot.objects.all()
    serializer_class = AvailabilitySlotSerializer

    def get_queryset(self):
        return AvailabilitySlot.objects.filter(
            start_at__gte=now(),
            status='OPEN'
        )

class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer

    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    search_fields = ['course__name']
    ordering_fields = ['start_at', 'end_at']

    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel_booking(self, request, pk=None):
        booking = self.get_object()
        reason = request.data.get('cancel_reason', '')
        user = request.user

        if booking.status.startswith('CANCELED'):
            return Response({'detail': 'Already canceled'}, status=http_status.HTTP_400_BAD_REQUEST)

        if user == booking.student:
            booking.status = 'CANCELED_BY_STUDENT'
        elif user == booking.tutor:
            booking.status = 'CANCELED_BY_TUTOR'
        else:
            return Response({'detail': 'Not allowed'}, status=http_status.HTTP_403_FORBIDDEN)

        booking.cancel_reason = reason
        booking.save()
        return Response({'detail': 'Booking canceled successfully'})
    
    def perform_create(self, serializer):
        booking = serializer.save()
        send_mail(
            subject="New Booking Confirmed",
            message=f"You have booked a session from {booking.start_at} to {booking.end_at}.",
            from_email="noreply@aurak.tutoring",
            recipient_list=[booking.student.email, booking.tutor.email],
            fail_silently=True
        )


@action(detail=False, methods=['get'], url_path='student-dashboard')
def student_dashboard(self, request):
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
