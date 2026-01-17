from django.contrib import admin
from .models import User, StudentProfile, TutorProfile, ChangeRequest
admin.site.register(User)
admin.site.register(StudentProfile)
admin.site.register(TutorProfile)
admin.site.register(ChangeRequest)
