from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CourseViewSet, LanguageViewSet, TutorLanguageViewSet, TeachesViewSet

router = DefaultRouter()
router.register(r'courses', CourseViewSet)
router.register(r'languages', LanguageViewSet)
router.register(r'tutor-languages', TutorLanguageViewSet)
router.register(r'teaches', TeachesViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
