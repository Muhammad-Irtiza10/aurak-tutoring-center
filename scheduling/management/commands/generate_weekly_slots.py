from django.core.management.base import BaseCommand
from scheduling.models import WeeklyAvailability, AvailabilitySlot
from datetime import datetime, timedelta, time
from django.utils.timezone import make_aware

class Command(BaseCommand):
    help = 'Generate availability slots based on WeeklyAvailability'

    def handle(self, *args, **kwargs):
        today = datetime.today().date()
        upcoming_monday = today + timedelta(days=(7 - today.weekday()))

        for avail in WeeklyAvailability.objects.all():
            for week in range(4):  # generate for 4 weeks ahead
                target_date = upcoming_monday + timedelta(days=week * 7)
                day_offset = ['MON','TUE','WED','THU'].index(avail.day_of_week)
                slot_date = target_date + timedelta(days=day_offset)

                start_dt = make_aware(datetime.combine(slot_date, avail.start_time))
                end_dt = make_aware(datetime.combine(slot_date, avail.end_time))

                # Check if this slot already exists
                exists = AvailabilitySlot.objects.filter(
                    tutor=avail.tutor,
                    start_at=start_dt,
                    end_at=end_dt
                ).exists()

                if not exists:
                    AvailabilitySlot.objects.create(
                        tutor=avail.tutor,
                        start_at=start_dt,
                        end_at=end_dt,
                        status='OPEN',
                        granularity_minutes=15
                    )
                    self.stdout.write(self.style.SUCCESS(f"Created slot on {slot_date} for {avail.tutor}"))
