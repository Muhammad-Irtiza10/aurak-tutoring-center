# scheduling/queries.py
from datetime import timedelta
from .models import AvailabilitySlot, Booking

def _merge(ranges):
    # ranges = [(start, end), ...]  (assumes sorted by start)
    merged = []
    for s,e in ranges:
        if not merged or s > merged[-1][1]:
            merged.append([s,e])
        else:
            merged[-1][1] = max(merged[-1][1], e)
    return [(s,e) for s,e in merged]

def get_free_windows_for_slot(slot):
    """Return non-overlapping (start,end) windows that are still free inside this slot."""
    confirmed = (Booking.objects
                 .filter(slot=slot, status='CONFIRMED')
                 .values_list('start_at','end_at'))
    # Sort & merge overlaps
    busy = sorted(list(confirmed), key=lambda x: x[0])
    busy = _merge(busy)

    free = []
    cur = slot.start_at
    for s,e in busy:
        if cur < s:
            free.append((cur, s))
        cur = max(cur, e)
    if cur < slot.end_at:
        free.append((cur, slot.end_at))
    return free

def split_into_granularity(free_windows, gran_minutes):
    """Yield granularity-sized slices inside each free window."""
    step = timedelta(minutes=gran_minutes)
    slices = []
    for start, end in free_windows:
        t = start
        while t + step <= end:
            slices.append((t, t+step))
            t = t + step
    return slices
