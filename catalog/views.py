from datetime import timedelta

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import SAFE_METHODS, AllowAny, BasePermission
from .models import Course, Language, TutorLanguage, Teaches
from .serializers import (
    CourseSerializer, LanguageSerializer, TutorLanguageSerializer, 
    TeachesSerializer, TutorListSerializer
)
from accounts.models import TutorProfile


class IsStaffOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or bool(request.user and request.user.is_staff)


class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer
    permission_classes = [IsStaffOrReadOnly]
    
    def get_queryset(self):
        queryset = Course.objects.all()
        # Filter by tutor if provided
        tutor = self.request.query_params.get('tutor', None)
        if tutor:
            tutor_courses = Teaches.objects.filter(tutor_id=tutor).values_list('course_id', flat=True)
            queryset = queryset.filter(id__in=tutor_courses)
        # Support search by name or code
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                name__icontains=search
            ) | queryset.filter(
                code__icontains=search
            )
        return queryset


class LanguageViewSet(viewsets.ModelViewSet):
    queryset = Language.objects.all()
    serializer_class = LanguageSerializer
    permission_classes = [IsStaffOrReadOnly]


class TutorLanguageViewSet(viewsets.ModelViewSet):
    queryset = TutorLanguage.objects.all()
    serializer_class = TutorLanguageSerializer
    permission_classes = [IsStaffOrReadOnly]


class TeachesViewSet(viewsets.ModelViewSet):
    queryset = Teaches.objects.all()
    serializer_class = TeachesSerializer
    permission_classes = [IsStaffOrReadOnly]


@api_view(['GET'])
@permission_classes([AllowAny])
def tutor_list(request):
    """
    List all tutors with optional filtering by course/subject
    Query params:
      - subject: Filter tutors who teach this course ID
    """
    from django.db.models import Avg, Count
    from reviews.models import Review
    
    tutors = TutorProfile.objects.select_related('user').all()
    
    # Filter by course/subject if provided
    subject_id = request.query_params.get('subject', None)
    if subject_id:
        # Get tutor IDs who teach this course
        tutor_ids = Teaches.objects.filter(course_id=subject_id).values_list('tutor_id', flat=True)
        tutors = tutors.filter(user_id__in=tutor_ids)
    
    # Update ratings for all tutors (in case they're stale)
    for tutor in tutors:
        stats = Review.objects.filter(tutor=tutor.user).aggregate(
            avg_rating=Avg('rating'),
            count=Count('id')
        )
        if stats['avg_rating'] is not None:
            tutor.rating_avg = stats['avg_rating']
            tutor.rating_count = stats['count']
    
    serializer = TutorListSerializer(tutors, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def tutor_detail(request, tutor_id):
    """Get detailed info for a specific tutor"""
    from django.db.models import Avg, Count
    from reviews.models import Review
    
    try:
        tutor = TutorProfile.objects.select_related('user').get(user_id=tutor_id)
        
        # Update rating (in case it's stale)
        stats = Review.objects.filter(tutor=tutor.user).aggregate(
            avg_rating=Avg('rating'),
            count=Count('id')
        )
        if stats['avg_rating'] is not None:
            tutor.rating_avg = stats['avg_rating']
            tutor.rating_count = stats['count']
        
        serializer = TutorListSerializer(tutor)
        return Response(serializer.data)
    except TutorProfile.DoesNotExist:
        return Response({"error": "Tutor not found"}, status=404)

@api_view(['GET'])
@permission_classes([AllowAny])
def stats(request):
    """Get system statistics for homepage"""
    from scheduling.models import Booking
    from accounts.models import User
    
    # Count tutors (users with role='TUTOR')
    tutors_count = User.objects.filter(role='TUTOR').count()
    
    # Count confirmed bookings
    sessions_count = Booking.objects.filter(status='CONFIRMED').count()
    
    # Count distinct courses/subjects
    subjects_count = Course.objects.count()

    now = timezone.now()
    active = Booking.objects.filter(status__in=['CONFIRMED', 'COMPLETED'])
    held = active.filter(start_at__lte=now)

    today = timezone.localdate()
    first_day = today - timedelta(days=13)
    per_day = {
        row['day']: row['n']
        for row in held.filter(start_at__date__gte=first_day)
        .annotate(day=TruncDate('start_at')).values('day').annotate(n=Count('id'))
    }
    daily = [
        {'date': (first_day + timedelta(days=i)).isoformat(), 'count': per_day.get(first_day + timedelta(days=i), 0)}
        for i in range(14)
    ]

    top_courses = [
        {'code': row['course__code'], 'name': row['course__name'], 'sessions': row['n']}
        for row in active.values('course__code', 'course__name').annotate(n=Count('id')).order_by('-n', 'course__name')[:5]
    ]

    return Response({
        'tutors': tutors_count,
        'sessions': sessions_count,
        'subjects': subjects_count,
        'recent': {
            'day': held.filter(start_at__gte=now - timedelta(days=1)).count(),
            'week': held.filter(start_at__gte=now - timedelta(days=7)).count(),
            'month': held.filter(start_at__gte=now - timedelta(days=30)).count(),
        },
        'daily': daily,
        'top_courses': top_courses,
    })