from rest_framework import serializers
from .models import User, StudentProfile, TutorProfile

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'gender', 'is_active']

class StudentProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer()
    class Meta:
        model = StudentProfile
        fields = ['id', 'user', 'major']

class TutorProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer()
    class Meta:
        model = TutorProfile
        fields = ['id', 'user', 'bio', 'experience_years', 'photo']
