# scheduling/services.py
from django.db import transaction
from django.utils import timezone
from django.core.exceptions import ValidationError
from .models import AvailabilitySlot, Booking

def _multiple_of(n, k):
    return (n % k) == 0

@transaction.atomic
def book_partial_slot(student, slot_id, course, start_at, end_at):
    # 1) Lock the slot (prevents two people from booking inside the same slot at once)
    slot = (AvailabilitySlot.objects
            .select_for_update()
            .get(pk=slot_id))

    if slot.status != 'OPEN':
        raise ValidationError("Slot is not open.")

    # 2) Basic bounds & granularity checks
    if not (slot.start_at <= start_at < end_at <= slot.end_at):
        raise ValidationError("Requested time must lie inside the slot.")
    gran = slot.granularity_minutes
    # Convert to seconds to check multiple
    total_secs = int((end_at - start_at).total_seconds())
    if not _multiple_of(total_secs, gran * 60):
        raise ValidationError(f"Duration must be a multiple of {gran} minutes.")
    # Optional: also align start on grid
    offs_secs = int((start_at - slot.start_at).total_seconds())
    if not _multiple_of(offs_secs, gran * 60):
        raise ValidationError(f"Start time must align to {gran}-minute grid within the slot.")

    # 3) Check for overlaps with existing CONFIRMED bookings for this slot
    conflicting = (Booking.objects
                   .select_for_update()
                   .filter(slot=slot, status='CONFIRMED')
                   .filter(start_at__lt=end_at, end_at__gt=start_at)
                   .exists())
    if conflicting:
        raise ValidationError("Requested minutes are already booked.")

    # 4) Create booking
    booking = Booking.objects.create(
        student=student,
        tutor=slot.tutor,
        course=course,
        slot=slot,
        start_at=start_at,
        end_at=end_at,
        status='CONFIRMED',
    )
    return booking

@transaction.atomic
def cancel_booking(booking_id, actor_user, reason:str, cancel_entire_slot=False):
    if not reason:
        raise ValidationError("Cancel reason is required.")

    booking = (Booking.objects
               .select_for_update()
               .select_related('slot', 'tutor', 'student')
               .get(pk=booking_id))

    # Optional guard: don’t allow cancel after the sub-session starts
    if booking.start_at <= timezone.now():
        raise ValidationError("Cannot cancel after the session start time.")

    if actor_user == booking.student:
        # Student cancel → free only this sub-interval
        booking.status = 'CANCELED_BY_STUDENT'
        booking.cancel_reason = reason
        booking.save(update_fields=['status', 'cancel_reason'])
        # Slot remains OPEN; those minutes become available again
        return booking

    if actor_user == booking.tutor:
        booking.status = 'CANCELED_BY_TUTOR'
        booking.cancel_reason = reason
        booking.save(update_fields=['status', 'cancel_reason'])

        if cancel_entire_slot:
            # Tutor unavailable -> cancel the whole slot:
            slot = booking.slot
            slot.status = 'CANCELED'
            slot.save(update_fields=['status'])
            # Auto-cancel any other future confirmed bookings inside the same slot
            others = (Booking.objects
                      .select_for_update()
                      .filter(slot=slot, status='CONFIRMED', start_at__gte=timezone.now()))
            for b in others:
                b.status = 'CANCELED_BY_TUTOR'
                b.cancel_reason = f"Slot canceled by tutor: {reason}"
                b.save(update_fields=['status','cancel_reason'])
        # Else: leave the slot OPEN; only this sub-interval is canceled (by tutor)
        return booking

    raise ValidationError("Only the booking student or the tutor can cancel this booking.")
