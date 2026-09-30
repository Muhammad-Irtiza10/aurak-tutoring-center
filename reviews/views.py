from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status as http_status
from rest_framework import permissions
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters
from .models import Review
from .serializers import ReviewSerializer


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['tutor', 'rating', 'booking']
    ordering_fields = ['created_at', 'rating']
    ordering = ['-created_at']  # Default to newest first
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    # Reviews can be read and posted; editing or deleting them is left to the admin site.
    http_method_names = ['get', 'post', 'head', 'options']

    def perform_create(self, serializer):
        """Create a review and ensure proper validation"""
        # The serializer checks the booking; the reviewed tutor always comes from that booking.
        serializer.save(tutor=serializer.validated_data['booking'].tutor)
    
    @action(detail=False, methods=['get'], url_path='check-reviewed')
    def check_reviewed(self, request):
        """Check if a booking has been reviewed"""
        booking_id = request.query_params.get('booking')
        if not booking_id:
            return Response({'error': 'booking parameter required'}, status=http_status.HTTP_400_BAD_REQUEST)
        
        exists = Review.objects.filter(booking_id=booking_id).exists()
        return Response({'reviewed': exists})
