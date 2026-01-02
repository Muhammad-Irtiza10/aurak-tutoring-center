from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.conf import settings
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from .models import User, StudentProfile, TutorProfile
from .serializers import (
    UserSerializer, StudentProfileSerializer, TutorProfileSerializer, 
    RegisterSerializer, StudentRegistrationSerializer, TutorRegistrationSerializer
)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer


class StudentProfileViewSet(viewsets.ModelViewSet):
    queryset = StudentProfile.objects.all()
    serializer_class = StudentProfileSerializer


class TutorProfileViewSet(viewsets.ModelViewSet):
    queryset = TutorProfile.objects.all()
    serializer_class = TutorProfileSerializer


@api_view(['POST'])
@permission_classes([AllowAny])
def register_student(request):
    """Register a new student with all required fields"""
    serializer = StudentRegistrationSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response({
            "user": UserSerializer(user).data,
            "message": "Student registered successfully. Please login."
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_tutor(request):
    """Register a new tutor with all required fields"""
    serializer = TutorRegistrationSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response({
            "user": UserSerializer(user).data,
            "message": "Tutor registered successfully. Please login."
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    """Legacy register endpoint - keeping for backward compatibility"""
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response({
            "user": UserSerializer(user).data,
            "message": "User registered successfully"
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    """
    Custom login endpoint that accepts email and password
    Returns JWT tokens on successful authentication
    """
    email = request.data.get('email')
    password = request.data.get('password')
    
    if not email or not password:
        return Response({
            'error': 'Please provide both email and password'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Find user by email
    try:
        user = User.objects.get(email=email)
        username = user.username
    except User.DoesNotExist:
        return Response({
            'error': 'Invalid email or password'
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    # Authenticate using username (since Django uses username for authentication)
    authenticated_user = authenticate(username=username, password=password)
    
    if authenticated_user is not None:
        # Generate JWT tokens
        refresh = RefreshToken.for_user(authenticated_user)
        
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(authenticated_user).data
        }, status=status.HTTP_200_OK)
    else:
        return Response({
            'error': 'Invalid email or password'
        }, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    """Get current user profile"""
    serializer = UserSerializer(request.user)
    return Response(serializer.data)


@api_view(['POST', 'GET'])
@permission_classes([AllowAny])
def import_data(request):
    """
    Temporary endpoint to import data from JSON fixture
    WARNING: This should be removed after data import is complete
    """
    from django.core.management import call_command
    from django.http import JsonResponse
    import os
    import traceback
    from pathlib import Path
    
    # Security: Only allow if SECRET_KEY contains 'dev' or a special flag is set
    if not os.environ.get('ALLOW_DATA_IMPORT', 'False') == 'True':
        return Response({
            'error': 'Data import not allowed. Set ALLOW_DATA_IMPORT=True environment variable.'
        }, status=status.HTTP_403_FORBIDDEN)
    
    try:
        # Check if file exists
        from django.conf import settings
        file_path = Path(settings.BASE_DIR) / 'data_backup.json'
        
        if not file_path.exists():
            return Response({
                'error': f'File not found: {file_path}',
                'base_dir': str(settings.BASE_DIR),
                'success': False
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Use smart import that handles dependencies correctly
        call_command('smart_import')
        return Response({
            'message': 'Database cleared and data imported successfully!',
            'success': True
        }, status=status.HTTP_200_OK)
    except Exception as e:
        import sys
        exc_type, exc_value, exc_traceback = sys.exc_info()
        tb_lines = traceback.format_exception(exc_type, exc_value, exc_traceback)
        return Response({
            'error': str(e),
            'traceback': ''.join(tb_lines),
            'success': False
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password(request):
    """
    Request password reset email
    Sends a password reset link to the user's email
    """
    email = request.data.get('email')
    
    if not email:
        return Response({
            'error': 'Please provide your email address'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        # Don't reveal if email exists or not (security best practice)
        return Response({
            'message': 'If your email is registered, you will receive a password reset link shortly.'
        }, status=status.HTTP_200_OK)
    
    # Generate password reset token
    token = default_token_generator.make_token(user)
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    
    # Build reset link (frontend URL)
    frontend_url = settings.FRONTEND_URL if hasattr(settings, 'FRONTEND_URL') else 'http://localhost:5173'
    reset_link = f"{frontend_url}/reset-password/{uid}/{token}"
    
    # Send email
    subject = 'AURAK Tutoring Center - Password Reset Request'
    message = f"""
Hello {user.first_name or 'User'},

You requested to reset your password for AURAK Tutoring Center.

Click the link below to reset your password:
{reset_link}

This link will expire in 24 hours.

If you didn't request this, please ignore this email.

Best regards,
AURAK Tutoring Center Team
    """
    
    try:
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL if hasattr(settings, 'DEFAULT_FROM_EMAIL') else settings.EMAIL_HOST_USER,
            [user.email],
            fail_silently=False,
        )
    except Exception as e:
        return Response({
            'error': 'Failed to send email. Please try again later.'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    return Response({
        'message': 'If your email is registered, you will receive a password reset link shortly.'
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password(request):
    """
    Reset password using token from email
    Requires: uid, token, new_password
    """
    uid = request.data.get('uid')
    token = request.data.get('token')
    new_password = request.data.get('new_password')
    
    if not all([uid, token, new_password]):
        return Response({
            'error': 'Please provide uid, token, and new password'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Validate password strength
    if len(new_password) < 8:
        return Response({
            'error': 'Password must be at least 8 characters long'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        # Decode user ID
        user_id = force_str(urlsafe_base64_decode(uid))
        user = User.objects.get(pk=user_id)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return Response({
            'error': 'Invalid reset link'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verify token
    if not default_token_generator.check_token(user, token):
        return Response({
            'error': 'Invalid or expired reset link'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Set new password
    user.set_password(new_password)
    user.save()
    
    return Response({
        'message': 'Password reset successfully. You can now login with your new password.'
    }, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):
    """Allow users to update their own profile information"""
    user = request.user
    data = request.data
    
    # Update basic user fields
    if 'first_name' in data:
        user.first_name = data['first_name']
    if 'last_name' in data:
        user.last_name = data['last_name']
    if 'email' in data:
        # Check if email is already taken by another user
        if User.objects.filter(email=data['email']).exclude(pk=user.pk).exists():
            return Response({'error': 'Email already in use'}, status=status.HTTP_400_BAD_REQUEST)
        user.email = data['email']
    if 'phone' in data:
        user.phone = data['phone']
    if 'gender' in data:
        user.gender = data['gender']
    
    user.save()
    
    # Update role-specific profile
    if user.role == 'TUTOR' and hasattr(user, 'tutor_profile'):
        tutor_profile = user.tutor_profile
        if 'bio' in data:
            tutor_profile.bio = data['bio']
        if 'experience_years' in data:
            try:
                tutor_profile.experience_years = int(data['experience_years'])
            except (ValueError, TypeError):
                return Response({'error': 'Invalid experience years'}, status=status.HTTP_400_BAD_REQUEST)
        tutor_profile.save()
    
    return Response({
        'message': 'Profile updated successfully',
        'user': UserSerializer(user).data
    }, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_tutor_courses(request):
    """Allow tutors to update the courses they teach"""
    user = request.user
    
    if user.role != 'TUTOR':
        return Response({'error': 'Only tutors can update courses'}, status=status.HTTP_403_FORBIDDEN)
    
    course_ids = request.data.get('course_ids', [])
    
    if not isinstance(course_ids, list):
        return Response({'error': 'course_ids must be a list'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Delete existing courses
    from catalog.models import Teaches
    Teaches.objects.filter(tutor=user).delete()
    
    # Add new courses
    from catalog.models import Course
    for course_id in course_ids:
        try:
            course = Course.objects.get(id=course_id)
            Teaches.objects.create(tutor=user, course=course)
        except Course.DoesNotExist:
            return Response({'error': f'Course with id {course_id} not found'}, status=status.HTTP_404_NOT_FOUND)
    
    return Response({
        'message': 'Courses updated successfully',
        'course_count': len(course_ids)
    }, status=status.HTTP_200_OK)


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def manage_weekly_availability(request):
    """Allow tutors to view and update their weekly teaching schedule"""
    user = request.user
    
    if user.role != 'TUTOR':
        return Response({'error': 'Only tutors can manage availability'}, status=status.HTTP_403_FORBIDDEN)
    
    from scheduling.models import WeeklyAvailability
    
    if request.method == 'GET':
        # Return current weekly availability
        availabilities = WeeklyAvailability.objects.filter(tutor=user)
        data = [{
            'id': avail.id,
            'day_of_week': avail.day_of_week,
            'start_time': avail.start_time.strftime('%H:%M'),
            'end_time': avail.end_time.strftime('%H:%M')
        } for avail in availabilities]
        return Response(data, status=status.HTTP_200_OK)
    
    elif request.method == 'PUT':
        # Update weekly availability
        schedules = request.data.get('schedules', [])
        
        if not isinstance(schedules, list):
            return Response({'error': 'schedules must be a list'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Delete existing schedules
        WeeklyAvailability.objects.filter(tutor=user).delete()
        
        # Create new schedules
        from datetime import time
        valid_days = ['MON', 'TUE', 'WED', 'THU']
        
        for schedule in schedules:
            day = schedule.get('day_of_week')
            start = schedule.get('start_time')  # Expected format: "HH:MM"
            end = schedule.get('end_time')      # Expected format: "HH:MM"
            
            if day not in valid_days:
                return Response({'error': f'Invalid day: {day}. Must be one of {valid_days}'}, status=status.HTTP_400_BAD_REQUEST)
            
            try:
                start_time = time.fromisoformat(start)
                end_time = time.fromisoformat(end)
            except (ValueError, TypeError):
                return Response({'error': 'Invalid time format. Use HH:MM (e.g., "14:00")'}, status=status.HTTP_400_BAD_REQUEST)
            
            if start_time >= end_time:
                return Response({'error': 'Start time must be before end time'}, status=status.HTTP_400_BAD_REQUEST)
            
            WeeklyAvailability.objects.create(
                tutor=user,
                day_of_week=day,
                start_time=start_time,
                end_time=end_time
            )
        
        return Response({
            'message': 'Weekly availability updated successfully',
            'schedule_count': len(schedules)
        }, status=status.HTTP_200_OK)
