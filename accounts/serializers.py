from rest_framework import serializers
from .models import User, StudentProfile, TutorProfile
from django.contrib.auth.password_validation import validate_password

class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = ['major', 'photo', 'student_id']

class TutorProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = TutorProfile
        fields = ['bio', 'experience_years', 'photo', 'rating_avg', 'rating_count']

class UserSerializer(serializers.ModelSerializer):
    student_profile = StudentProfileSerializer(source='studentprofile', read_only=True)
    tutor_profile = TutorProfileSerializer(source='tutorprofile', read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'gender', 'phone', 'is_active', 'student_profile', 'tutor_profile']
        read_only_fields = ['id', 'is_active']

class StudentRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for student registration with all required fields"""
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    major = serializers.CharField(required=True)
    student_id = serializers.CharField(required=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password2', 'first_name', 'last_name', 'gender', 'phone', 'major', 'student_id']
        
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Password fields didn't match."})
        
        # Check if email already exists
        if User.objects.filter(email=attrs['email']).exists():
            raise serializers.ValidationError({"email": "A user with this email already exists."})
        
        # Check if username already exists
        if User.objects.filter(username=attrs['username']).exists():
            raise serializers.ValidationError({"username": "A user with this username already exists."})
        
        # Check if student_id already exists
        if StudentProfile.objects.filter(student_id=attrs['student_id']).exists():
            raise serializers.ValidationError({"student_id": "A student with this ID already exists."})
        
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password2')
        major = validated_data.pop('major')
        student_id = validated_data.pop('student_id')
        
        # Create user with STUDENT role
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            gender=validated_data.get('gender', ''),
            phone=validated_data.get('phone', ''),
            role='STUDENT'
        )
        
        # Create student profile with major and student_id
        StudentProfile.objects.create(user=user, major=major, student_id=student_id)
        
        return user

class TutorRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for tutor registration with all required fields"""
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    bio = serializers.CharField(required=True)
    experience_years = serializers.IntegerField(required=True, min_value=0)
    photo = serializers.URLField(required=False, allow_blank=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password2', 'first_name', 'last_name', 
                  'gender', 'phone', 'bio', 'experience_years', 'photo']
        
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Password fields didn't match."})
        
        # Check if email already exists
        if User.objects.filter(email=attrs['email']).exists():
            raise serializers.ValidationError({"email": "A user with this email already exists."})
        
        # Check if username already exists
        if User.objects.filter(username=attrs['username']).exists():
            raise serializers.ValidationError({"username": "A user with this username already exists."})
        
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password2')
        bio = validated_data.pop('bio')
        experience_years = validated_data.pop('experience_years')
        photo = validated_data.pop('photo', '')
        
        # Create user with TUTOR role
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            gender=validated_data.get('gender', ''),
            phone=validated_data.get('phone', ''),
            role='TUTOR'
        )
        
        # Create tutor profile
        TutorProfile.objects.create(
            user=user, 
            bio=bio, 
            experience_years=experience_years,
            photo=photo
        )
        
        return user

class RegisterSerializer(serializers.ModelSerializer):
    """Legacy serializer - keeping for backward compatibility"""
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password2', 'first_name', 'last_name', 'role', 'gender', 'phone']
        
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Password fields didn't match."})
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        
        # Create profile based on role
        if user.role == 'STUDENT':
            StudentProfile.objects.create(user=user)
        elif user.role == 'TUTOR':
            TutorProfile.objects.create(user=user)
            
        return user

class StudentProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer()
    class Meta:
        model = StudentProfile
        fields = ['user', 'major']

class TutorProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer()
    class Meta:
        model = TutorProfile
        fields = ['user', 'bio', 'experience_years', 'photo', 'rating_avg', 'rating_count']


