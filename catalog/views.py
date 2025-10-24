from rest_framework import viewsets
from .models import Course, Language, TutorLanguage, Teaches
from .serializers import CourseSerializer, LanguageSerializer, TutorLanguageSerializer, TeachesSerializer


class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer


class LanguageViewSet(viewsets.ModelViewSet):
    queryset = Language.objects.all()
    serializer_class = LanguageSerializer


class TutorLanguageViewSet(viewsets.ModelViewSet):
    queryset = TutorLanguage.objects.all()
    serializer_class = TutorLanguageSerializer


class TeachesViewSet(viewsets.ModelViewSet):
    queryset = Teaches.objects.all()
    serializer_class = TeachesSerializer