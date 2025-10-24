from rest_framework import serializers
from .models import Course, Language, TutorLanguage, Teaches

class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = ['id', 'code', 'name', 'department']

class LanguageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Language
        fields = ['id', 'name']

class TutorLanguageSerializer(serializers.ModelSerializer):
    class Meta:
        model = TutorLanguage
        fields = ['id', 'tutor', 'language']

class TeachesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Teaches
        fields = ['id', 'tutor', 'course']
