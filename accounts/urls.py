from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    UserViewSet, StudentProfileViewSet, TutorProfileViewSet, 
    register, register_student, register_tutor, login, me, import_data,
    forgot_password, reset_password, update_profile, update_tutor_courses, 
    manage_weekly_availability
)

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'students', StudentProfileViewSet)
router.register(r'tutors', TutorProfileViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('register/', register, name='register'),  # Legacy
    path('register/student/', register_student, name='register-student'),
    path('register/tutor/', register_tutor, name='register-tutor'),
    path('login/', login, name='login'),  # Custom email-based login
    path('me/', me, name='me'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('import-data/', import_data, name='import-data'),  # Temporary data import
    path('forgot-password/', forgot_password, name='forgot-password'),
    path('reset-password/', reset_password, name='reset-password'),
    path('update-profile/', update_profile, name='update-profile'),
    path('update-courses/', update_tutor_courses, name='update-tutor-courses'),
    path('weekly-availability/', manage_weekly_availability, name='manage-weekly-availability'),
]

