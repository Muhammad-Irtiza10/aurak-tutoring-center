from django.db import migrations

def copy_slot_times_into_bookings(apps, schema_editor):
    Booking = apps.get_model('scheduling', 'Booking')
    for b in Booking.objects.select_related('slot').all():
        # If already set (future data), skip
        if b.start_at and b.end_at:
            continue
        # Backfill from the slot's full window
        b.start_at = b.slot.start_at
        b.end_at   = b.slot.end_at
        b.save(update_fields=['start_at', 'end_at'])

def noop(apps, schema_editor):
    pass

class Migration(migrations.Migration):

    dependencies = [
        ('scheduling', '0003_availabilityslot_granularity_minutes_booking_end_at_and_more'),
    ]

    operations = [
        migrations.RunPython(copy_slot_times_into_bookings, noop),
    ]
