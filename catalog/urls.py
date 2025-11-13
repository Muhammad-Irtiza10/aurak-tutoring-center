from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CourseViewSet, LanguageViewSet, TutorLanguageViewSet, 
    TeachesViewSet, tutor_list, tutor_detail, stats
)

router = DefaultRouter()
router.register(r'courses', CourseViewSet)
router.register(r'languages', LanguageViewSet)
router.register(r'tutor-languages', TutorLanguageViewSet)
router.register(r'teaches', TeachesViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('tutors/', tutor_list, name='tutor-list'),
    path('tutors/<int:tutor_id>/', tutor_detail, name='tutor-detail'),
    path('stats/', stats, name='stats'),
]

