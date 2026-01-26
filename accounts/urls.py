from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    UserViewSet, StudentProfileViewSet, TutorProfileViewSet, 
    register, register_student, register_tutor, login, me, import_data,
    forgot_password, reset_password, update_profile, update_tutor_info,
    update_tutor_courses, manage_weekly_availability, get_my_courses,
    get_pending_requests, approve_change_request, reject_change_request,
    upload_profile_picture, remove_profile_picture, manager_analytics, tutor_analytics, student_analytics, reset_analytics,
    generate_slots, verify_student_otp, verify_tutor_otp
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
    path('verify-otp/student/', verify_student_otp, name='verify-student-otp'),
    path('verify-otp/tutor/', verify_tutor_otp, name='verify-tutor-otp'),
    path('login/', login, name='login'),  # Custom email-based login
    path('me/', me, name='me'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('import-data/', import_data, name='import-data'),  # Temporary data import
    path('forgot-password/', forgot_password, name='forgot-password'),
    path('reset-password/', reset_password, name='reset-password'),
    path('update-profile/', update_profile, name='update-profile'),
    path('update-tutor-info/', update_tutor_info, name='update-tutor-info'),
    path('update-courses/', update_tutor_courses, name='update-tutor-courses'),
    path('my-courses/', get_my_courses, name='get-my-courses'),
    path('weekly-availability/', manage_weekly_availability, name='manage-weekly-availability'),
    path('upload-profile-picture/', upload_profile_picture, name='upload-profile-picture'),
    path('remove-profile-picture/', remove_profile_picture, name='remove-profile-picture'),
    # Manager endpoints
    path('manager/pending-requests/', get_pending_requests, name='get-pending-requests'),
    path('manager/approve/<int:request_id>/', approve_change_request, name='approve-change-request'),
    path('manager/reject/<int:request_id>/', reject_change_request, name='reject-change-request'),
    path('manager/analytics/', manager_analytics, name='manager-analytics'),
    path('manager/analytics/tutor/<int:tutor_id>/', tutor_analytics, name='tutor-analytics'),
    path('manager/analytics/student/<int:student_id>/', student_analytics, name='student-analytics'),
    path('manager/reset-analytics/', reset_analytics, name='reset-analytics'),
    path('manager/generate-slots/', generate_slots, name='generate-slots'),
]

