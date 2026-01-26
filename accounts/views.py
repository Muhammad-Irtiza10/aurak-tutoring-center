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
import requests
import base64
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
    """Register a new student - Step 1: Send OTP to email"""
    from .models import PendingRegistration
    from datetime import timedelta
    from django.utils import timezone
    import random
    
    serializer = StudentRegistrationSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if email already exists in User model
    email = serializer.validated_data['email']
    if User.objects.filter(email=email).exists():
        return Response({"email": ["User with this email already exists."]}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    # Generate 6-digit OTP
    otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
    
    # Store registration data temporarily (remove password2, keep password for later)
    registration_data = serializer.validated_data.copy()
    registration_data.pop('password2', None)
    
    # Delete any existing pending registration for this email
    PendingRegistration.objects.filter(email=email).delete()
    
    # Create pending registration with 10-minute expiration
    expires_at = timezone.now() + timedelta(minutes=10)
    PendingRegistration.objects.create(
        email=email,
        role='STUDENT',
        registration_data=registration_data,
        otp=otp,
        expires_at=expires_at
    )
    
    # Send OTP email
    try:
        send_mail(
            subject='Verify Your Email - AURAK Tutoring Center',
            message=f'''Welcome to AURAK Tutoring Center!

Your verification code is: {otp}

This code will expire in 10 minutes.

If you didn't request this, please ignore this email.

AURAK Tutoring Center
            ''',
            from_email="noreply@aurak.tutoring",
            recipient_list=[email],
            fail_silently=False,
        )
    except Exception as e:
        return Response({"error": "Failed to send OTP email. Please try again."}, 
                       status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    return Response({
        "message": "OTP sent to your email. Please verify to complete registration.",
        "email": email
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_student_otp(request):
    """Verify OTP and create student account"""
    from .models import PendingRegistration
    from django.utils import timezone
    
    email = request.data.get('email')
    otp = request.data.get('otp')
    
    if not email or not otp:
        return Response({"error": "Email and OTP are required."}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    try:
        pending = PendingRegistration.objects.get(email=email, role='STUDENT')
    except PendingRegistration.DoesNotExist:
        return Response({"error": "No pending registration found for this email."}, 
                       status=status.HTTP_404_NOT_FOUND)
    
    # Check if OTP expired
    if timezone.now() > pending.expires_at:
        pending.delete()
        return Response({"error": "OTP has expired. Please register again."}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    # Check if OTP matches
    if pending.otp != otp:
        return Response({"error": "Invalid OTP. Please try again."}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    # OTP is valid - create the user account
    registration_data = pending.registration_data
    
    # Create user
    user = User.objects.create_user(
        username=registration_data['username'],
        email=registration_data['email'],
        password=registration_data['password'],
        first_name=registration_data['first_name'],
        last_name=registration_data['last_name'],
        role='STUDENT',
        gender=registration_data.get('gender', ''),
        phone=registration_data.get('phone', '')
    )
    
    # Create student profile
    StudentProfile.objects.create(
        user=user,
        major=registration_data.get('major', '')
    )
    
    # Delete pending registration
    pending.delete()
    
    # Generate JWT tokens
    refresh = RefreshToken.for_user(user)
    
    return Response({
        "user": UserSerializer(user).data,
        "message": "Student registered successfully!",
        "access": str(refresh.access_token),
        "refresh": str(refresh)
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_tutor(request):
    """Register a new tutor - Step 1: Send OTP to email"""
    from .models import PendingRegistration
    from .serializers import TutorRegistrationSerializer
    from datetime import timedelta
    from django.utils import timezone
    import random
    
    # Validate the data
    serializer = TutorRegistrationSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if email already exists in User model
    email = serializer.validated_data['email']
    if User.objects.filter(email=email).exists():
        return Response({"email": ["User with this email already exists."]}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    # Generate 6-digit OTP
    otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
    
    # Store registration data temporarily (remove password2, keep password for later)
    registration_data = serializer.validated_data.copy()
    registration_data.pop('password2', None)
    
    # Delete any existing pending registration for this email
    PendingRegistration.objects.filter(email=email).delete()
    
    # Create pending registration with 10-minute expiration
    expires_at = timezone.now() + timedelta(minutes=10)
    PendingRegistration.objects.create(
        email=email,
        role='TUTOR',
        registration_data=registration_data,
        otp=otp,
        expires_at=expires_at
    )
    
    # Send OTP email
    try:
        send_mail(
            subject='Verify Your Email - AURAK Tutoring Center',
            message=f'''Welcome to AURAK Tutoring Center!

Your verification code is: {otp}

This code will expire in 10 minutes.

After verification, your tutor account will be pending manager approval.

If you didn't request this, please ignore this email.

AURAK Tutoring Center
            ''',
            from_email="noreply@aurak.tutoring",
            recipient_list=[email],
            fail_silently=False,
        )
    except Exception as e:
        return Response({"error": "Failed to send OTP email. Please try again."}, 
                       status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    return Response({
        "message": "OTP sent to your email. Please verify to submit registration for approval.",
        "email": email
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_tutor_otp(request):
    """Verify OTP and create tutor registration request for manager approval"""
    from .models import PendingRegistration, ChangeRequest
    from django.utils import timezone
    
    email = request.data.get('email')
    otp = request.data.get('otp')
    
    if not email or not otp:
        return Response({"error": "Email and OTP are required."}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    try:
        pending = PendingRegistration.objects.get(email=email, role='TUTOR')
    except PendingRegistration.DoesNotExist:
        return Response({"error": "No pending registration found for this email."}, 
                       status=status.HTTP_404_NOT_FOUND)
    
    # Check if OTP expired
    if timezone.now() > pending.expires_at:
        pending.delete()
        return Response({"error": "OTP has expired. Please register again."}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    # Check if OTP matches
    if pending.otp != otp:
        return Response({"error": "Invalid OTP. Please try again."}, 
                       status=status.HTTP_400_BAD_REQUEST)
    
    # OTP is valid - create change request for manager approval
    registration_data = pending.registration_data
    
    ChangeRequest.objects.create(
        tutor=None,  # No tutor yet
        change_type='TUTOR_REGISTRATION',
        old_data={},  # No old data for new registration
        new_data=registration_data
    )
    
    # Delete pending registration
    pending.delete()
    
    return Response({
        "message": "Email verified! Your tutor registration is now pending manager approval.",
        "pending": True
    }, status=status.HTTP_200_OK)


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
    """Allow users to update their own profile information - Creates change request for tutors"""
    user = request.user
    data = request.data
    
    # For tutors, create a change request instead of direct update
    if user.role == 'TUTOR':
        from .models import ChangeRequest
        
        # Collect old data
        old_data = {
            'first_name': user.first_name,
            'last_name': user.last_name,
            'email': user.email,
            'phone': user.phone,
            'gender': user.gender
        }
        
        # Validate email if changed
        if 'email' in data and data['email'] != user.email:
            if User.objects.filter(email=data['email']).exclude(pk=user.pk).exists():
                return Response({'error': 'Email already in use'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Create change request
        ChangeRequest.objects.create(
            tutor=user,
            change_type='PROFILE',
            old_data=old_data,
            new_data=data
        )
        
        return Response({
            'message': 'Change request submitted successfully. Waiting for manager approval.',
            'pending': True
        }, status=status.HTTP_200_OK)
    
    # For non-tutors (students, managers, admin), update directly
    if 'first_name' in data:
        user.first_name = data['first_name']
    if 'last_name' in data:
        user.last_name = data['last_name']
    if 'email' in data:
        if User.objects.filter(email=data['email']).exclude(pk=user.pk).exists():
            return Response({'error': 'Email already in use'}, status=status.HTTP_400_BAD_REQUEST)
        user.email = data['email']
    if 'phone' in data:
        user.phone = data['phone']
    if 'gender' in data:
        user.gender = data['gender']
    
    user.save()
    
    return Response({
        'message': 'Profile updated successfully',
        'user': UserSerializer(user).data
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_my_courses(request):
    """Get courses taught by the current tutor"""
    user = request.user
    
    if user.role != 'TUTOR':
        return Response({'courses': []}, status=status.HTTP_200_OK)
    
    from catalog.models import Teaches
    
    teaches = Teaches.objects.filter(tutor=user).select_related('course')
    courses = [{'id': t.course.id, 'name': t.course.name} for t in teaches]
    
    return Response({'courses': courses}, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_tutor_info(request):
    """Allow tutors to update tutor-specific info"""
    user = request.user
    
    if user.role != 'TUTOR':
        return Response({'error': 'Only tutors can update tutor info'}, status=status.HTTP_403_FORBIDDEN)
    
    if not hasattr(user, 'tutor_profile'):
        return Response({'error': 'Tutor profile not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # If only updating photo, save directly without approval
    if 'photo' in request.data and len(request.data) == 1:
        user.tutor_profile.photo = request.data['photo']
        user.tutor_profile.save()
        
        # Return updated user data
        from .serializers import UserSerializer
        serializer = UserSerializer(user)
        return Response({
            'message': 'Profile picture updated successfully',
            'user': serializer.data
        }, status=status.HTTP_200_OK)
    
    # For bio/experience changes, require approval
    from .models import ChangeRequest
    
    # Collect old data
    old_data = {
        'bio': user.tutor_profile.bio,
        'experience_years': user.tutor_profile.experience_years,
    }
    
    # Remove photo from change request if present
    new_data = {k: v for k, v in request.data.items() if k != 'photo'}
    
    # Create change request for bio/experience
    ChangeRequest.objects.create(
        tutor=user,
        change_type='TUTOR_INFO',
        old_data=old_data,
        new_data=new_data
    )
    
    return Response({
        'message': 'Change request submitted successfully. Waiting for manager approval.',
        'pending': True
    }, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_tutor_courses(request):
    """Allow tutors to update the courses they teach - Creates change request"""
    user = request.user
    
    if user.role != 'TUTOR':
        return Response({'error': 'Only tutors can update courses'}, status=status.HTTP_403_FORBIDDEN)
    
    course_ids = request.data.get('course_ids', [])
    
    if not isinstance(course_ids, list):
        return Response({'error': 'course_ids must be a list'}, status=status.HTTP_400_BAD_REQUEST)
    
    from .models import ChangeRequest
    from catalog.models import Teaches, Course
    
    # Validate that all courses exist
    for course_id in course_ids:
        if not Course.objects.filter(id=course_id).exists():
            return Response({'error': f'Course with id {course_id} not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Get current course IDs
    current_courses = list(Teaches.objects.filter(tutor=user).values_list('course_id', flat=True))
    
    # Create change request
    ChangeRequest.objects.create(
        tutor=user,
        change_type='COURSES',
        old_data={'course_ids': current_courses},
        new_data={'course_ids': course_ids}
    )
    
    return Response({
        'message': 'Change request submitted successfully. Waiting for manager approval.',
        'pending': True,
        'course_count': len(course_ids)
    }, status=status.HTTP_200_OK)


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def manage_weekly_availability(request):
    """Allow tutors to view and update their weekly teaching schedule - Creates change request for PUT"""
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
        schedules = request.data.get('schedules', [])
        
        if not isinstance(schedules, list):
            return Response({'error': 'schedules must be a list'}, status=status.HTTP_400_BAD_REQUEST)
        
        from datetime import time
        from .models import ChangeRequest
        valid_days = ['MON', 'TUE', 'WED', 'THU']
        
        # Validate schedules first
        for schedule in schedules:
            day = schedule.get('day_of_week')
            start = schedule.get('start_time')
            end = schedule.get('end_time')
            
            if day not in valid_days:
                return Response({'error': f'Invalid day: {day}. Must be one of {valid_days}'}, status=status.HTTP_400_BAD_REQUEST)
            
            try:
                start_time = time.fromisoformat(start)
                end_time = time.fromisoformat(end)
            except (ValueError, TypeError):
                return Response({'error': 'Invalid time format. Use HH:MM (e.g., "14:00")'}, status=status.HTTP_400_BAD_REQUEST)
            
            if start_time >= end_time:
                return Response({'error': 'Start time must be before end time'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Get current availability
        current_availability = [{
            'day_of_week': avail.day_of_week,
            'start_time': avail.start_time.strftime('%H:%M'),
            'end_time': avail.end_time.strftime('%H:%M')
        } for avail in WeeklyAvailability.objects.filter(tutor=user)]
        
        # Create change request
        ChangeRequest.objects.create(
            tutor=user,
            change_type='AVAILABILITY',
            old_data={'schedules': current_availability},
            new_data={'schedules': schedules}
        )
        
        return Response({
            'message': 'Change request submitted successfully. Waiting for manager approval.',
            'pending': True,
            'schedule_count': len(schedules)
        }, status=status.HTTP_200_OK)


# ============ MANAGER DASHBOARD ENDPOINTS ============

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_pending_requests(request):
    """Get all pending change requests - Manager only"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can view change requests'}, status=status.HTTP_403_FORBIDDEN)
    
    from .models import ChangeRequest
    from catalog.models import Course
    
    pending_requests = ChangeRequest.objects.filter(status='PENDING').select_related('tutor', 'tutor__tutorprofile')
    
    data = []
    for req in pending_requests:
        # Handle tutor registration separately (no tutor yet)
        if req.change_type == 'TUTOR_REGISTRATION':
            tutor_name = f"{req.new_data.get('first_name', '')} {req.new_data.get('last_name', '')}".strip()
            tutor_email = req.new_data.get('email', 'N/A')
            formatted_data = {
                'id': req.id,
                'tutor_name': tutor_name or 'New Tutor',
                'tutor_email': tutor_email,
                'change_type': req.change_type,
                'old_data': {},
                'new_data': req.new_data,
                'created_at': req.created_at.isoformat(),
            }
            data.append(formatted_data)
            continue
        
        # Get tutor info for existing tutors
        tutor_info = {
            'id': req.tutor.id,
            'name': f"{req.tutor.first_name} {req.tutor.last_name}",
            'email': req.tutor.email
        }
        
        # Format old_data and new_data
        old_data_formatted = req.old_data.copy()
        new_data_formatted = req.new_data.copy()
        
        # Add course names for COURSES type
        if req.change_type == 'COURSES':
            old_course_ids = req.old_data.get('course_ids', [])
            new_course_ids = req.new_data.get('course_ids', [])
            
            old_courses = Course.objects.filter(id__in=old_course_ids).values_list('name', flat=True)
            new_courses = Course.objects.filter(id__in=new_course_ids).values_list('name', flat=True)
            
            old_data_formatted['course_names'] = list(old_courses)
            new_data_formatted['course_names'] = list(new_courses)
        
        # Format the change data for easy display
        formatted_data = {
            'id': req.id,
            'tutor_name': tutor_info['name'],
            'tutor_email': tutor_info['email'],
            'change_type': req.change_type,
            'old_data': old_data_formatted,
            'new_data': new_data_formatted,
            'created_at': req.created_at.isoformat(),
        }
        
        data.append(formatted_data)
    
    return Response({'requests': data}, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def approve_change_request(request, request_id):
    """Approve a change request and apply the changes - Manager only"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can approve change requests'}, status=status.HTTP_403_FORBIDDEN)
    
    from .models import ChangeRequest
    from django.utils import timezone
    
    try:
        change_request = ChangeRequest.objects.get(id=request_id, status='PENDING')
    except ChangeRequest.DoesNotExist:
        return Response({'error': 'Change request not found or already processed'}, status=status.HTTP_404_NOT_FOUND)
    
    tutor = change_request.tutor
    new_data = change_request.new_data
    
    # Apply the changes based on type
    if change_request.change_type == 'TUTOR_REGISTRATION':
        # Create new tutor account
        user = User.objects.create_user(
            username=new_data['username'],
            email=new_data['email'],
            password=new_data['password'],
            first_name=new_data['first_name'],
            last_name=new_data['last_name'],
            gender=new_data.get('gender', ''),
            phone=new_data.get('phone', ''),
            role='TUTOR'
        )
        
        # Create tutor profile
        TutorProfile.objects.create(
            user=user,
            bio=new_data.get('bio', ''),
            experience_years=int(new_data.get('experience_years', 0)),
            photo=new_data.get('photo', '')
        )
        
    elif change_request.change_type == 'PROFILE':
        # Update basic profile
        if 'first_name' in new_data:
            tutor.first_name = new_data['first_name']
        if 'last_name' in new_data:
            tutor.last_name = new_data['last_name']
        if 'email' in new_data:
            tutor.email = new_data['email']
        if 'phone' in new_data:
            tutor.phone = new_data['phone']
        if 'gender' in new_data:
            tutor.gender = new_data['gender']
        tutor.save()
        
    elif change_request.change_type == 'TUTOR_INFO':
        # Update tutor profile (bio and experience only, photo saved directly)
        tutor_profile = tutor.tutor_profile
        if 'bio' in new_data:
            tutor_profile.bio = new_data['bio']
        if 'experience_years' in new_data:
            tutor_profile.experience_years = int(new_data['experience_years'])
        tutor_profile.save()
        
    elif change_request.change_type == 'COURSES':
        # Update courses
        from catalog.models import Teaches, Course
        Teaches.objects.filter(tutor=tutor).delete()
        
        for course_id in new_data.get('course_ids', []):
            course = Course.objects.get(id=course_id)
            Teaches.objects.create(tutor=tutor, course=course)
            
    elif change_request.change_type == 'AVAILABILITY':
        # Update weekly availability
        from scheduling.models import WeeklyAvailability
        from datetime import time
        
        WeeklyAvailability.objects.filter(tutor=tutor).delete()
        
        for schedule in new_data.get('schedules', []):
            WeeklyAvailability.objects.create(
                tutor=tutor,
                day_of_week=schedule['day_of_week'],
                start_time=time.fromisoformat(schedule['start_time']),
                end_time=time.fromisoformat(schedule['end_time'])
            )
        
        # Delete old OPEN slots (future only, preserve booked ones)
        from scheduling.models import AvailabilitySlot
        from datetime import datetime, timedelta
        from django.utils.timezone import make_aware, now
        
        # Delete all future OPEN slots for this tutor (they're from the old schedule)
        AvailabilitySlot.objects.filter(
            tutor=tutor,
            status='OPEN',
            start_at__gte=now()
        ).delete()
        
        # Now generate new slots based on the new schedule
        today = datetime.today().date()
        upcoming_monday = today + timedelta(days=(7 - today.weekday()))
        
        for avail in WeeklyAvailability.objects.filter(tutor=tutor):
            for week in range(4):  # generate for 4 weeks ahead
                target_date = upcoming_monday + timedelta(days=week * 7)
                day_offset = ['MON','TUE','WED','THU'].index(avail.day_of_week)
                slot_date = target_date + timedelta(days=day_offset)
                
                start_dt = make_aware(datetime.combine(slot_date, avail.start_time))
                end_dt = make_aware(datetime.combine(slot_date, avail.end_time))
                
                # Create the new slot (we already deleted old OPEN ones above)
                AvailabilitySlot.objects.create(
                    tutor=avail.tutor,
                    start_at=start_dt,
                    end_at=end_dt,
                    status='OPEN',
                    granularity_minutes=15
                )
    
    # Mark as approved
    change_request.status = 'APPROVED'
    change_request.reviewed_at = timezone.now()
    change_request.reviewed_by = user
    change_request.save()
    
    # Send approval email to tutor
    try:
        # Get tutor email (for TUTOR_REGISTRATION, user was just created)
        tutor_email = tutor.email if tutor else new_data.get('email')
        tutor_name = f"{tutor.first_name} {tutor.last_name}" if tutor else f"{new_data.get('first_name', '')} {new_data.get('last_name', '')}"
        
        # Customize message based on change type
        change_type_display = {
            'TUTOR_REGISTRATION': 'Tutor Registration',
            'PROFILE': 'Profile Information Update',
            'TUTOR_INFO': 'Tutor Information Update',
            'COURSES': 'Course Selection Update',
            'AVAILABILITY': 'Weekly Availability Update'
        }.get(change_request.change_type, 'Change Request')
        
        if change_request.change_type == 'TUTOR_REGISTRATION':
            email_message = f'''Congratulations {tutor_name}!

Your tutor registration has been approved by the manager.

You can now log in to your account and start offering tutoring sessions.

Email: {tutor_email}

Welcome to the AURAK Tutoring Center team!

AURAK Tutoring Center
            '''
        else:
            email_message = f'''Hello {tutor_name},

Your {change_type_display} request has been approved by the manager.

The changes are now active in your profile.

Thank you for keeping your information up to date.

AURAK Tutoring Center
            '''
        
        send_mail(
            subject=f'Request Approved - {change_type_display}',
            message=email_message,
            from_email="noreply@aurak.tutoring",
            recipient_list=[tutor_email],
            fail_silently=True,
        )
    except Exception as e:
        # Don't fail the approval if email fails
        pass
    
    return Response({
        'message': 'Change request approved, changes applied, and availability slots auto-generated successfully'
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_change_request(request, request_id):
    """Reject a change request - Manager only"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can reject change requests'}, status=status.HTTP_403_FORBIDDEN)
    
    from .models import ChangeRequest
    from django.utils import timezone
    
    try:
        change_request = ChangeRequest.objects.get(id=request_id, status='PENDING')
    except ChangeRequest.DoesNotExist:
        return Response({'error': 'Change request not found or already processed'}, status=status.HTTP_404_NOT_FOUND)
    
    rejection_reason = request.data.get('reason', '')
    
    # Mark as rejected
    change_request.status = 'REJECTED'
    change_request.reviewed_at = timezone.now()
    change_request.reviewed_by = user
    change_request.rejection_reason = rejection_reason
    change_request.save()
    
    # Send rejection email to tutor
    try:
        # Get tutor email and name
        tutor = change_request.tutor
        new_data = change_request.new_data
        
        if tutor:
            tutor_email = tutor.email
            tutor_name = f"{tutor.first_name} {tutor.last_name}"
        else:
            # For TUTOR_REGISTRATION rejection
            tutor_email = new_data.get('email')
            tutor_name = f"{new_data.get('first_name', '')} {new_data.get('last_name', '')}"
        
        # Customize message based on change type
        change_type_display = {
            'TUTOR_REGISTRATION': 'Tutor Registration',
            'PROFILE': 'Profile Information Update',
            'TUTOR_INFO': 'Tutor Information Update',
            'COURSES': 'Course Selection Update',
            'AVAILABILITY': 'Weekly Availability Update'
        }.get(change_request.change_type, 'Change Request')
        
        reason_text = f"\n\nReason: {rejection_reason}" if rejection_reason else ""
        
        email_message = f'''Hello {tutor_name},

Unfortunately, your {change_type_display} request has been rejected by the manager.{reason_text}

If you have any questions or would like to submit a new request, please contact the tutoring center manager.

AURAK Tutoring Center
        '''
        
        send_mail(
            subject=f'Request Rejected - {change_type_display}',
            message=email_message,
            from_email="noreply@aurak.tutoring",
            recipient_list=[tutor_email],
            fail_silently=True,
        )
    except Exception as e:
        # Don't fail the rejection if email fails
        pass
    
    return Response({
        'message': 'Change request rejected successfully'
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_profile_picture(request):
    """Upload profile picture to ImgBB and save to user profile"""
    if 'photo' not in request.FILES:
        return Response({'error': 'No photo file provided'}, status=status.HTTP_400_BAD_REQUEST)
    
    photo = request.FILES['photo']
    
    # Validate file size (max 32MB - ImgBB limit)
    if photo.size > 32 * 1024 * 1024:
        return Response({'error': 'File size must be less than 32MB'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Validate file type
    allowed_types = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'image/gif']
    if photo.content_type not in allowed_types:
        return Response({'error': 'Only JPEG, PNG, WebP, and GIF images are allowed'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if API key is configured
    api_key = settings.IMGBB_API_KEY
    if not api_key:
        return Response({'error': 'Image upload service not configured'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    
    try:
        # Convert image to base64
        image_data = base64.b64encode(photo.read()).decode('utf-8')
        
        # Upload to ImgBB
        url = 'https://api.imgbb.com/1/upload'
        payload = {
            'key': api_key,
            'image': image_data,
            'name': f'user_{request.user.id}_{photo.name}'
        }
        
        response = requests.post(url, data=payload)
        
        if response.status_code != 200:
            raise Exception(f'ImgBB API error: {response.text}')
        
        result = response.json()
        
        if not result.get('success'):
            raise Exception('Image upload failed')
        
        photo_url = result['data']['url']
        
        # Save photo URL to user's profile based on role
        user = request.user
        if user.role == 'TUTOR' and hasattr(user, 'tutorprofile'):
            user.tutorprofile.photo = photo_url
            user.tutorprofile.save()
        elif user.role == 'STUDENT' and hasattr(user, 'studentprofile'):
            user.studentprofile.photo = photo_url
            user.studentprofile.save()
        
        # Refresh user from database to get updated profile data
        user.refresh_from_db()
        
        # Return updated user data
        from .serializers import UserSerializer
        serializer = UserSerializer(user)
        
        return Response({
            'message': 'Profile picture uploaded successfully',
            'photo_url': photo_url,
            'user': serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': f'Failed to upload image: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_profile_picture(request):
    """Remove profile picture from user profile"""
    user = request.user
    
    try:
        if user.role == 'TUTOR' and hasattr(user, 'tutorprofile'):
            user.tutorprofile.photo = ''
            user.tutorprofile.save()
        elif user.role == 'STUDENT' and hasattr(user, 'studentprofile'):
            user.studentprofile.photo = ''
            user.studentprofile.save()
        
        # Refresh user from database
        user.refresh_from_db()
        
        # Return updated user data
        from .serializers import UserSerializer
        serializer = UserSerializer(user)
        
        return Response({
            'message': 'Profile picture removed successfully',
            'user': serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': f'Failed to remove picture: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def manager_analytics(request):
    """Get analytics data for manager dashboard"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can access analytics'}, status=status.HTTP_403_FORBIDDEN)
    
    from scheduling.models import Booking
    from reviews.models import Review
    from django.db.models import Count, Avg, Q
    from django.utils import timezone
    from datetime import timedelta
    
    # Get current month start for daily chart
    now = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(seconds=1)
    
    # Total availability slots (total sessions available)
    from scheduling.models import AvailabilitySlot
    total_sessions = AvailabilitySlot.objects.count()
    
    # Overall stats for ALL TIME (not just current month)
    total_bookings = Booking.objects.count()
    completed_bookings = Booking.objects.filter(status='COMPLETED').count()
    cancelled_bookings = Booking.objects.filter(status__startswith='CANCELED').count()
    confirmed_bookings = Booking.objects.filter(status='CONFIRMED').count()
    
    # Get active tutors (tutors who have any bookings)
    active_tutors = Booking.objects.values('tutor').distinct().count()
    
    # Top tutors by bookings (all time)
    top_tutors = Booking.objects.values(
        'tutor__first_name', 'tutor__last_name', 'tutor_id'
    ).annotate(
        booking_count=Count('id')
    ).order_by('-booking_count')[:5]
    
    # Daily bookings for the current month (for chart)
    daily_bookings = []
    for day in range(1, now.day + 1):
        day_start = month_start.replace(day=day)
        day_end = day_start + timedelta(days=1)
        count = Booking.objects.filter(
            start_at__gte=day_start,
            start_at__lt=day_end
        ).count()
        daily_bookings.append({
            'date': day_start.strftime('%Y-%m-%d'),
            'count': count
        })
    
    # All tutors list for dropdown
    tutors = User.objects.filter(role='TUTOR').values(
        'id', 'first_name', 'last_name', 'email'
    ).order_by('first_name')
    
    # All students list for dropdown - include student_profile with student_id
    from .serializers import UserSerializer
    students = User.objects.filter(role='STUDENT').order_by('first_name')
    students_serialized = UserSerializer(students, many=True).data
    
    return Response({
        'overall_stats': {
            'total_sessions': total_sessions,
            'total_bookings': total_bookings,
            'completed': completed_bookings,
            'cancelled': cancelled_bookings,
            'confirmed': confirmed_bookings,
            'active_tutors': active_tutors,
            'completion_rate': round((completed_bookings / total_bookings * 100) if total_bookings > 0 else 0, 1)
        },
        'top_tutors': list(top_tutors),
        'daily_bookings': daily_bookings,
        'tutors_list': list(tutors),
        'students_list': students_serialized
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def tutor_analytics(request, tutor_id):
    """Get analytics for a specific tutor"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can access analytics'}, status=status.HTTP_403_FORBIDDEN)
    
    from scheduling.models import Booking
    from reviews.models import Review
    from django.db.models import Count, Avg
    from django.utils import timezone
    from datetime import timedelta
    
    try:
        tutor = User.objects.get(id=tutor_id, role='TUTOR')
    except User.DoesNotExist:
        return Response({'error': 'Tutor not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Get current month start for daily chart
    now = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(seconds=1)
    
    # Tutor stats for ALL TIME (not just current month)
    total_bookings = Booking.objects.filter(tutor=tutor).count()
    completed = Booking.objects.filter(tutor=tutor, status='COMPLETED').count()
    cancelled = Booking.objects.filter(tutor=tutor, status__startswith='CANCELED').count()
    confirmed = Booking.objects.filter(tutor=tutor, status='CONFIRMED').count()
    
    # Unique students (all time)
    unique_students = Booking.objects.filter(tutor=tutor).values('student').distinct().count()
    
    # Calculate total teaching hours (sum of unique SLOT durations with COMPLETED bookings)
    # Tutors are paid for the full slot duration, not individual booking durations
    from scheduling.models import AvailabilitySlot
    
    # Get all unique slots that have at least one COMPLETED booking
    slots_with_completed = AvailabilitySlot.objects.filter(
        tutor=tutor,
        booking__status='COMPLETED'
    ).distinct()
    
    total_teaching_minutes = 0
    for slot in slots_with_completed:
        if slot.start_at and slot.end_at:
            duration = (slot.end_at - slot.start_at).total_seconds() / 60
            total_teaching_minutes += duration
    total_teaching_hours = round(total_teaching_minutes / 60, 2)
    
    # Reviews - Fix the field reference to use booking__student
    reviews = Review.objects.filter(tutor=tutor).select_related('booking__student').values(
        'rating', 'comment', 'created_at', 
        'booking__student__first_name', 'booking__student__last_name'
    ).order_by('-created_at')[:10]
    
    # Get average rating - calculate directly from reviews for accuracy
    rating_data = Review.objects.filter(tutor=tutor).aggregate(avg=Avg('rating'), count=Count('id'))
    avg_rating = float(rating_data['avg']) if rating_data['avg'] else 0
    review_count = rating_data['count']
    
    # Daily bookings for tutor
    daily_bookings = []
    for day in range(1, now.day + 1):
        day_start = month_start.replace(day=day)
        day_end = day_start + timedelta(days=1)
        count = Booking.objects.filter(
            tutor=tutor,
            start_at__gte=day_start,
            start_at__lt=day_end
        ).count()
        daily_bookings.append({
            'date': day_start.strftime('%Y-%m-%d'),
            'count': count
        })
    
    # Calculate daily teaching hours for current month (COMPLETED bookings only)
    # Tutors are paid for the full SLOT duration, not individual booking durations
    daily_hours = []
    for day in range(1, (month_end - month_start).days + 1):
        day_start = month_start.replace(day=day)
        day_end = day_start + timedelta(days=1)
        
        # Get all unique slots for this day that have at least one COMPLETED booking
        day_slots = AvailabilitySlot.objects.filter(
            tutor=tutor,
            booking__status='COMPLETED',
            start_at__gte=day_start,
            start_at__lt=day_end
        ).distinct()
        
        # Calculate total hours from slot durations
        day_total_minutes = 0
        for slot in day_slots:
            if slot.start_at and slot.end_at:
                duration = (slot.end_at - slot.start_at).total_seconds() / 60
                day_total_minutes += duration
        
        day_hours = round(day_total_minutes / 60, 2) if day_total_minutes > 0 else 0
        daily_hours.append({
            'date': day_start.strftime('%Y-%m-%d'),
            'hours': day_hours
        })
    
    return Response({
        'tutor_info': {
            'id': tutor.id,
            'name': f"{tutor.first_name} {tutor.last_name}",
            'email': tutor.email
        },
        'stats': {
            'total_bookings': total_bookings,
            'completed': completed,
            'cancelled': cancelled,
            'confirmed': confirmed,
            'unique_students': unique_students,
            'avg_rating': float(avg_rating),
            'completion_rate': round((completed / total_bookings * 100) if total_bookings > 0 else 0, 1),
            'total_teaching_hours': total_teaching_hours
        },
        'daily_bookings': daily_bookings,
        'daily_hours': daily_hours,
        'recent_reviews': list(reviews)
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def student_analytics(request, student_id):
    """Get analytics for a specific student"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can access analytics'}, status=status.HTTP_403_FORBIDDEN)
    
    from scheduling.models import Booking
    from reviews.models import Review
    from django.db.models import Count
    from django.utils import timezone
    from datetime import timedelta
    
    try:
        student = User.objects.get(id=student_id, role='STUDENT')
    except User.DoesNotExist:
        return Response({'error': 'Student not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Get current month start for daily chart
    now = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(seconds=1)
    
    # Student stats for ALL TIME
    total_bookings = Booking.objects.filter(student=student).count()
    completed = Booking.objects.filter(student=student, status='COMPLETED').count()
    cancelled_by_student = Booking.objects.filter(student=student, status='CANCELED_BY_STUDENT').count()
    cancelled_by_tutor = Booking.objects.filter(student=student, status='CANCELED_BY_TUTOR').count()
    total_cancelled = cancelled_by_student + cancelled_by_tutor
    confirmed = Booking.objects.filter(student=student, status='CONFIRMED').count()
    
    # Unique tutors (all time)
    unique_tutors = Booking.objects.filter(student=student).values('tutor').distinct().count()
    
    # Unique courses (all time)
    unique_courses = Booking.objects.filter(student=student).values('course').distinct().count()
    
    # Calculate total study hours (sum of COMPLETED booking durations)
    # Use actual_duration_minutes when available (tutor-reported), otherwise use booked duration
    total_study_minutes = 0
    completed_bookings = Booking.objects.filter(student=student, status='COMPLETED')
    for booking in completed_bookings:
        if booking.actual_duration_minutes:
            # Use tutor-reported actual duration
            total_study_minutes += booking.actual_duration_minutes
        elif booking.start_at and booking.end_at:
            # Fallback to booked duration
            duration = (booking.end_at - booking.start_at).total_seconds() / 60
            total_study_minutes += duration
    total_study_hours = round(total_study_minutes / 60, 2)
    
    # Reviews written by this student
    reviews_written = Review.objects.filter(booking__student=student).select_related('tutor', 'booking__course').values(
        'rating', 'comment', 'created_at',
        'tutor__first_name', 'tutor__last_name', 'booking__course__name'
    ).order_by('-created_at')[:10]
    
    # Daily bookings for student (current month)
    daily_bookings = []
    for day in range(1, now.day + 1):
        day_start = month_start.replace(day=day)
        day_end = day_start + timedelta(days=1)
        count = Booking.objects.filter(
            student=student,
            start_at__gte=day_start,
            start_at__lt=day_end
        ).count()
        daily_bookings.append({
            'date': day_start.strftime('%Y-%m-%d'),
            'count': count
        })
    
    # Most booked courses
    course_stats = Booking.objects.filter(student=student).values(
        'course__name'
    ).annotate(count=Count('id')).order_by('-count')[:5]
    
    return Response({
        'student_info': {
            'id': student.id,
            'name': f"{student.first_name} {student.last_name}",
            'email': student.email,
            'major': getattr(student.studentprofile, 'major', 'N/A')
        },
        'stats': {
            'total_bookings': total_bookings,
            'completed': completed,
            'cancelled_by_student': cancelled_by_student,
            'cancelled_by_tutor': cancelled_by_tutor,
            'total_cancelled': total_cancelled,
            'confirmed': confirmed,
            'unique_tutors': unique_tutors,
            'unique_courses': unique_courses,
            'attendance_rate': round((completed / total_bookings * 100) if total_bookings > 0 else 0, 1),
            'total_study_hours': total_study_hours
        },
        'daily_bookings': daily_bookings,
        'course_breakdown': list(course_stats),
        'recent_reviews': list(reviews_written)
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reset_analytics(request):
    """Reset all analytics data (Manager only - for new semester)"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can reset analytics'}, status=status.HTTP_403_FORBIDDEN)
    
    from scheduling.models import Booking, AvailabilitySlot, WeeklyAvailability
    from reviews.models import Review
    from accounts.models import TutorProfile
    
    try:
        # Count before deletion for confirmation message
        bookings_count = Booking.objects.count()
        reviews_count = Review.objects.count()
        slots_count = AvailabilitySlot.objects.count()
        weekly_count = WeeklyAvailability.objects.count()
        
        # Delete all bookings
        Booking.objects.all().delete()
        
        # Delete all reviews
        Review.objects.all().delete()
        
        # Delete all availability slots
        AvailabilitySlot.objects.all().delete()
        
        # Delete weekly availability
        WeeklyAvailability.objects.all().delete()
        
        # Reset all tutor profile ratings
        TutorProfile.objects.all().update(rating_avg=0, rating_count=0)
        
        return Response({
            'message': 'Analytics reset successfully',
            'deleted': {
                'bookings': bookings_count,
                'reviews': reviews_count,
                'availability_slots': slots_count,
                'weekly_availability': weekly_count
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': f'Failed to reset analytics: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_slots(request):
    """Generate availability slots from weekly availability (Manager only)"""
    user = request.user
    
    if user.role != 'MANAGER':
        return Response({'error': 'Only managers can generate slots'}, status=status.HTTP_403_FORBIDDEN)
    
    from scheduling.models import WeeklyAvailability, AvailabilitySlot
    from datetime import datetime, timedelta
    from django.utils.timezone import make_aware
    
    try:
        created_count = 0
        today = datetime.today().date()
        upcoming_monday = today + timedelta(days=(7 - today.weekday()))
        
        for avail in WeeklyAvailability.objects.all():
            for week in range(4):  # generate for 4 weeks ahead
                target_date = upcoming_monday + timedelta(days=week * 7)
                day_offset = ['MON','TUE','WED','THU'].index(avail.day_of_week)
                slot_date = target_date + timedelta(days=day_offset)
                
                start_dt = make_aware(datetime.combine(slot_date, avail.start_time))
                end_dt = make_aware(datetime.combine(slot_date, avail.end_time))
                
                # Check if this slot already exists
                exists = AvailabilitySlot.objects.filter(
                    tutor=avail.tutor,
                    start_at=start_dt,
                    end_at=end_dt
                ).exists()
                
                if not exists:
                    AvailabilitySlot.objects.create(
                        tutor=avail.tutor,
                        start_at=start_dt,
                        end_at=end_dt,
                        status='OPEN',
                        granularity_minutes=15
                    )
                    created_count += 1
        
        return Response({
            'message': f'Successfully generated {created_count} new availability slots',
            'created_count': created_count
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': f'Failed to generate slots: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
