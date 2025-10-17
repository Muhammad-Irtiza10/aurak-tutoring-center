# scheduling/services.py
from django.db import transaction
from django.utils import timezone
from django.core.mail import send_mail
from .models import AvailabilitySlot, Booking

@transaction.atomic
def book_slot(student, slot_id, course):
    # Lock the slot row to avoid double booking
    slot = AvailabilitySlot.objects.select_for_update().get(pk=slot_id)

    if slot.status != 'OPEN':
        raise ValueError("Slot is not open")

    # If a CONFIRMED booking already exists, block this booking
    if Booking.objects.select_for_update().filter(slot=slot, status='CONFIRMED').exists():
        raise ValueError("Slot already booked")

    booking = Booking.objects.create(
        student=student,
        tutor=slot.tutor,
        course=course,
        slot=slot,
        status='CONFIRMED',
    )

    # (Optional) notify both parties
    # send_mail("Booking confirmed", f"Your session is booked for {slot.start_at}.", from_email, [student.email, slot.tutor.email])

    return booking

@transaction.atomic
def cancel_booking(booking_id, actor_user, reason: str):
    if not reason:
        raise ValueError("Cancel reason is required")

    booking = Booking.objects.select_for_update().select_related('slot', 'tutor', 'student').get(pk=booking_id)

    # Optional guard: don’t allow cancel after start time
    if booking.slot.start_at <= timezone.now():
        raise ValueError("Cannot cancel after the session start time")

    if actor_user == booking.student:
        booking.status = 'CANCELED_BY_STUDENT'
        booking.cancel_reason = reason
        booking.save(update_fields=['status', 'cancel_reason'])
        # Student cancel → DO NOT touch slot; it stays OPEN.
        # Now the same slot can be re-booked because only confirmed bookings are unique.
        # send_mail("Booking canceled by student", reason, from_email, [booking.tutor.email])

    elif actor_user == booking.tutor:
        booking.status = 'CANCELED_BY_TUTOR'
        booking.cancel_reason = reason
        booking.save(update_fields=['status', 'cancel_reason'])

        # Tutor cancel → mark slot as CANCELED so it won't show up again
        slot = booking.slot
        slot.status = 'CANCELED'
        slot.save(update_fields=['status'])
        # send_mail("Booking canceled by tutor", reason, from_email, [booking.student.email])

    else:
        raise PermissionError("Only the booking student or tutor can cancel this booking")

    return booking
