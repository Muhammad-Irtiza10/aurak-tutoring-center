from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    ROLE_CHOICES = [('STUDENT','Student'),('TUTOR','Tutor'),('ADMIN','Admin'),('MANAGER','Manager')]
    GENDER_CHOICES = [('MALE','Male'),('FEMALE','Female'),('OTHER','Other')]
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, blank=True)
    phone = models.CharField(max_length=30, blank=True)

class StudentProfile(models.Model):
    user = models.OneToOneField('accounts.User', on_delete=models.CASCADE, primary_key=True)
    major = models.CharField(max_length=120, blank=True)
    photo = models.URLField(max_length=500, blank=True, help_text="Profile picture URL")
    student_id = models.CharField(max_length=20, unique=True, default='', blank=True, help_text="University Student ID")

class TutorProfile(models.Model):
    user = models.OneToOneField('accounts.User', on_delete=models.CASCADE, primary_key=True)
    bio = models.TextField(blank=True)
    experience_years = models.PositiveSmallIntegerField(default=0)
    photo = models.URLField(blank=True)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    rating_count = models.PositiveIntegerField(default=0)


class PendingRegistration(models.Model):
    """Model to store temporary registration data with OTP for email verification"""
    ROLE_CHOICES = [('STUDENT', 'Student'), ('TUTOR', 'Tutor')]
    
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    registration_data = models.JSONField(help_text="Temporary storage for registration form data")
    otp = models.CharField(max_length=6)
    attempts = models.PositiveSmallIntegerField(default=0, help_text="Wrong OTP guesses so far")
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(help_text="OTP expiration time (10 minutes from creation)")
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.email} ({self.role})"


class ChangeRequest(models.Model):
    """Model to store pending profile/course/availability change requests from tutors"""
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected')
    ]
    CHANGE_TYPE_CHOICES = [
        ('PROFILE', 'Profile Information'),
        ('TUTOR_INFO', 'Tutor Information'),
        ('COURSES', 'Courses'),
        ('AVAILABILITY', 'Weekly Availability'),
        ('TUTOR_REGISTRATION', 'Tutor Registration'),
    ]
    
    tutor = models.ForeignKey(User, on_delete=models.CASCADE, limit_choices_to={'role': 'TUTOR'}, null=True, blank=True)
    change_type = models.CharField(max_length=20, choices=CHANGE_TYPE_CHOICES)
    old_data = models.JSONField(help_text="Current data before change")
    new_data = models.JSONField(help_text="Requested new data")
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, 
                                    related_name='reviewed_requests', limit_choices_to={'role': 'MANAGER'})
    rejection_reason = models.TextField(blank=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.tutor.get_full_name()} - {self.get_change_type_display()} ({self.status})"
