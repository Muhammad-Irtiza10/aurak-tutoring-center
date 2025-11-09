from django.db import models
from django.conf import settings
from django.db.models import Avg, Count
from scheduling.models import Booking

class Review(models.Model):
    booking = models.OneToOneField(Booking, on_delete=models.PROTECT)
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, limit_choices_to={'role':'TUTOR'})
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def save(self, *args, **kwargs):
        """Update tutor's average rating when review is saved"""
        super().save(*args, **kwargs)
        self.update_tutor_rating()
    
    def delete(self, *args, **kwargs):
        """Update tutor's average rating when review is deleted"""
        tutor = self.tutor
        super().delete(*args, **kwargs)
        self.update_tutor_rating_for_tutor(tutor)
    
    def update_tutor_rating(self):
        """Recalculate and update the tutor's average rating"""
        self.update_tutor_rating_for_tutor(self.tutor)
    
    @staticmethod
    def update_tutor_rating_for_tutor(tutor):
        """Update the average rating for a specific tutor"""
        from accounts.models import TutorProfile
        
        # Calculate new average rating
        stats = Review.objects.filter(tutor=tutor).aggregate(
            avg_rating=Avg('rating'),
            count=Count('id')
        )
        
        # Update or create tutor profile
        profile, _ = TutorProfile.objects.get_or_create(user=tutor)
        profile.rating_avg = stats['avg_rating'] or 0
        profile.rating_count = stats['count'] or 0
        profile.save()
