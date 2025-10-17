# scheduling/queries.py
from django.db.models import Exists, OuterRef
from django.utils import timezone
from .models import AvailabilitySlot, Booking

def get_open_slots_for_tutor(tutor, start_from=None):
    if start_from is None:
        start_from = timezone.now()

    confirmed = Booking.objects.filter(slot=OuterRef('pk'), status='CONFIRMED')

    return (
        AvailabilitySlot.objects
        .filter(tutor=tutor, status='OPEN', start_at__gte=start_from)
        .annotate(has_confirmed=Exists(confirmed))
        .filter(has_confirmed=False)
        .order_by('start_at')
    )
