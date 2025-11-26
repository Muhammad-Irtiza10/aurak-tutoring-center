from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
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

