from rest_framework import serializers
from .models import Course, Language, TutorLanguage, Teaches
from accounts.models import TutorProfile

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

class TutorListSerializer(serializers.ModelSerializer):
    """Serializer for public tutor list (frontend)"""
    id = serializers.IntegerField(source='user.id')
    name = serializers.SerializerMethodField()
    email = serializers.CharField(source='user.email')
    avatar_url = serializers.CharField(source='photo', allow_blank=True)
    avg_rating = serializers.SerializerMethodField()
    
    class Meta:
        model = TutorProfile
        fields = ['id', 'name', 'email', 'bio', 'avatar_url', 'avg_rating', 'experience_years']
    
    def get_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or obj.user.username
    
    def get_avg_rating(self, obj):
        """Return average rating as float, defaulting to 0"""
        return float(obj.rating_avg) if obj.rating_avg else 0.0

