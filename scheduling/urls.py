from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AvailabilitySlotViewSet, BookingViewSet, get_free_booking_options, run_session_reminders

router = DefaultRouter()
router.register(r'slots', AvailabilitySlotViewSet)
router.register(r'bookings', BookingViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('slots/<int:slot_id>/free-options/', get_free_booking_options, name='free-booking-options'),
    path('run-reminders/', run_session_reminders, name='run-session-reminders'),
]
