from django.core.management.base import BaseCommand
from django.db.models import Avg, Count
from reviews.models import Review
from accounts.models import TutorProfile, User


class Command(BaseCommand):
    help = 'Update tutor average ratings based on existing reviews'

    def handle(self, *args, **options):
        self.stdout.write('Updating tutor ratings...')
        
        # Get all tutors
        tutors = User.objects.filter(role='TUTOR')
        
        for tutor in tutors:
            # Calculate average rating
            stats = Review.objects.filter(tutor=tutor).aggregate(
                avg_rating=Avg('rating'),
                count=Count('id')
            )
            
            # Update or create tutor profile
            profile, created = TutorProfile.objects.get_or_create(user=tutor)
            profile.rating_avg = stats['avg_rating'] or 0
            profile.rating_count = stats['count'] or 0
            profile.save()
            
            if stats['count']:
                self.stdout.write(
                    self.style.SUCCESS(
                        f'Updated {tutor.username}: {stats["avg_rating"]:.2f} avg from {stats["count"]} reviews'
                    )
                )
        
        self.stdout.write(self.style.SUCCESS('Successfully updated all tutor ratings!'))
