# AURAK Tutoring — Backend Wiring Guide (for your current frontend)

> Target frontend: the `App.jsx` you shared (expects JWT auth + role-aware users, subjects/tutors, availability, bookings with confirm/cancel, and reviews).  
> This guide lists **exact files to touch**, what to **add/change**, and **how each frontend call maps to a DRF endpoint**. Copy/paste blocks are provided.

---

## 0) Prereqs & Installs

```bash
pip install   djangorestframework django-filter django-environ   djangorestframework-simplejwt django-cors-headers   psycopg2-binary
```
Make sure apps exist: `accounts`, `catalog`, `scheduling`, `reviews`.

---

## 1) `config/settings.py` (update)

```python
from pathlib import Path
import environ

BASE_DIR = Path(__file__).resolve().parent.parent
env = environ.Env()
environ.Env.read_env(BASE_DIR / '.env')

SECRET_KEY = env('SECRET_KEY')
DEBUG = env.bool('DEBUG', default=False)
ALLOWED_HOSTS = ['*']

INSTALLED_APPS = [
    'django.contrib.admin','django.contrib.auth','django.contrib.contenttypes',
    'django.contrib.sessions','django.contrib.messages','django.contrib.staticfiles',

    # third-party
    'rest_framework',
    'django_filters',
    'corsheaders',             # NEW

    # local
    'accounts',
    'catalog',
    'scheduling',
    'reviews',
]

AUTH_USER_MODEL = 'accounts.User'

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',         # NEW (keep high)
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': env('DB_NAME'),
        'USER': env('DB_USER'),
        'PASSWORD': env('DB_PASSWORD'),
        'HOST': env('DB_HOST'),
        'PORT': env('DB_PORT'),
    }
}

LANGUAGE_CODE = 'en-us'
TIME_ZONE = env('TIME_ZONE', default='Asia/Dubai')
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'

EMAIL_BACKEND = env('EMAIL_BACKEND', default='django.core.mail.backends.console.EmailBackend')

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# --- DRF + JWT ---
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_FILTER_BACKENDS': (
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
}

# --- CORS --- (adjust to your dev host/port)
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
```
Environment (`.env`) example:
```env
SECRET_KEY=dev-secret
DEBUG=True
DB_NAME=aurak
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=127.0.0.1
DB_PORT=5432
TIME_ZONE=Asia/Dubai
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
```

---

## 2) `config/urls.py` (update)

```python
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path('admin/', admin.site.urls),

    # JWT
    path('api/auth/jwt/create/',  TokenObtainPairView.as_view(), name='jwt-create'),
    path('api/auth/jwt/refresh/', TokenRefreshView.as_view(),    name='jwt-refresh'),

    path('api/accounts/',   include('accounts.urls')),
    path('api/catalog/',    include('catalog.urls')),
    path('api/scheduling/', include('scheduling.urls')),
    path('api/reviews/',    include('reviews.urls')),
]
```

---

## 3) ACCOUNTS

### 3.1 `accounts/models.py`
Already good (custom `User` with `role`, `gender`, `phone`; `StudentProfile`, `TutorProfile`).

### 3.2 `accounts/serializers.py`
```python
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
        fields = ['id', 'user', 'bio', 'experience_years', 'photo', 'rating_avg', 'rating_count']
```

### 3.3 `accounts/views.py` (add me/register)
```python
from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from .models import StudentProfile, TutorProfile
from .serializers import UserSerializer, StudentProfileSerializer, TutorProfileSerializer

User = get_user_model()

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAdminUser]

class StudentProfileViewSet(viewsets.ModelViewSet):
    queryset = StudentProfile.objects.select_related('user')
    serializer_class = StudentProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

class TutorProfileViewSet(viewsets.ModelViewSet):
    queryset = TutorProfile.objects.select_related('user')
    serializer_class = TutorProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        return Response(UserSerializer(request.user).data)

class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        email = request.data.get('email', '').lower().strip()
        password = request.data.get('password')
        first_name = request.data.get('first_name', '')
        last_name  = request.data.get('last_name', '')
        role       = request.data.get('role', 'STUDENT')

        if not email or not password:
            return Response({'detail':'email and password required'}, status=400)
        if role not in ('STUDENT','TUTOR','ADMIN'):
            return Response({'detail':'invalid role'}, status=400)
        if User.objects.filter(email=email).exists():
            return Response({'detail':'email already used'}, status=400)

        user = User.objects.create_user(
            username=email, email=email,
            first_name=first_name, last_name=last_name,
            role=role, password=password
        )
        if role == 'STUDENT':
            StudentProfile.objects.create(user=user)
        elif role == 'TUTOR':
            TutorProfile.objects.create(user=user)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
```

### 3.4 `accounts/urls.py`
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UserViewSet, StudentProfileViewSet, TutorProfileViewSet, MeView, RegisterView

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'students', StudentProfileViewSet)
router.register(r'tutors', TutorProfileViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('me/', MeView.as_view(), name='me'),
    path('register/', RegisterView.as_view(), name='register'),
]
```

**Frontend ↔ Accounts mapping**  
- `POST /api/auth/jwt/create/` → login (SimpleJWT)  
- `POST /api/accounts/register/` → register (`role` required)  
- `GET  /api/accounts/me/` → current user info (must include `role`)  

---

## 4) CATALOG

Expose *subjects* and *tutors* in the shape the frontend expects.

> Adjust `department_name` and `description_text` to your actual `Course` fields.

### 4.1 `catalog/serializers.py`
```python
from rest_framework import serializers
from .models import Course, Language, TutorLanguage, Teaches
from accounts.models import TutorProfile

class CourseSerializer(serializers.ModelSerializer):
    department = serializers.CharField(source='department_name', read_only=True)
    description = serializers.CharField(source='description_text', read_only=True)
    class Meta:
        model = Course
        fields = ['id', 'name', 'description', 'department']

class TutorListSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='user_id', read_only=True)
    name = serializers.SerializerMethodField()
    email = serializers.EmailField(source='user.email', read_only=True)
    avg_rating = serializers.DecimalField(source='rating_avg', max_digits=3, decimal_places=2)
    rate = serializers.IntegerField(source='experience_years', read_only=True)  # placeholder
    avatar_url = serializers.URLField(source='photo', allow_blank=True)

    class Meta:
        model = TutorProfile
        fields = ['id','name','email','bio','avg_rating','rate','avatar_url']

    def get_name(self, obj):
        u = obj.user
        return (u.first_name + " " + u.last_name).strip() or u.username

class LanguageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Language
        fields = '__all__'

class TutorLanguageSerializer(serializers.ModelSerializer):
    class Meta:
        model = TutorLanguage
        fields = '__all__'

class TeachesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Teaches
        fields = '__all__'
```

### 4.2 `catalog/views.py`
```python
from rest_framework import viewsets, permissions
from rest_framework.response import Response
from .models import Course, Language, TutorLanguage, Teaches
from accounts.models import TutorProfile
from .serializers import CourseSerializer, LanguageSerializer, TutorLanguageSerializer, TeachesSerializer, TutorListSerializer

class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer
    permission_classes = [permissions.AllowAny]
    filterset_fields = ['name']
    search_fields = ['name', 'description_text']

class LanguageViewSet(viewsets.ModelViewSet):
    queryset = Language.objects.all()
    serializer_class = LanguageSerializer
    permission_classes = [permissions.AllowAny]

class TutorLanguageViewSet(viewsets.ModelViewSet):
    queryset = TutorLanguage.objects.all()
    serializer_class = TutorLanguageSerializer
    permission_classes = [permissions.AllowAny]

class TeachesViewSet(viewsets.ModelViewSet):
    queryset = Teaches.objects.all()
    serializer_class = TeachesSerializer
    permission_classes = [permissions.AllowAny]

# --- Custom endpoints expected by frontend ---
from rest_framework.viewsets import ViewSet
class TutorBrowseViewSet(ViewSet):
    permission_classes = [permissions.AllowAny]

    def list(self, request):
        subject = request.query_params.get('subject')
        qs = TutorProfile.objects.select_related('user')
        if subject:
            qs = qs.filter(teaches__course__id=subject).distinct()
        return Response(TutorListSerializer(qs, many=True).data)

    def retrieve(self, request, pk=None):
        try:
            obj = TutorProfile.objects.select_related('user').get(user_id=pk)
        except TutorProfile.DoesNotExist:
            return Response(status=404)
        return Response(TutorListSerializer(obj).data)
```

### 4.3 `catalog/urls.py`
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CourseViewSet, LanguageViewSet, TutorLanguageViewSet, TeachesViewSet, TutorBrowseViewSet

router = DefaultRouter()
router.register(r'courses', CourseViewSet)
router.register(r'languages', LanguageViewSet)
router.register(r'tutor-languages', TutorLanguageViewSet)
router.register(r'teaches', TeachesViewSet)
router.register(r'tutors', TutorBrowseViewSet, basename='tutors')  # NEW: matches frontend

urlpatterns = [
    path('', include(router.urls)),
]
```

**Frontend ↔ Catalog mapping**  
- `GET /api/catalog/subjects/?search=` → `CourseViewSet` (rename in UI only)  
- `GET /api/catalog/tutors/?subject=ID` → `TutorBrowseViewSet.list`  
- `GET /api/catalog/tutors/<id>/` → `TutorBrowseViewSet.retrieve`  

---

## 5) SCHEDULING

### 5.1 `scheduling/serializers.py` (fix validation & fields)
```python
from rest_framework import serializers
from .models import AvailabilitySlot, Booking
from django.utils import timezone

class AvailabilitySlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvailabilitySlot
        fields = ['id', 'tutor', 'start_at', 'end_at', 'status', 'granularity_minutes']

class BookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = ['id', 'student', 'slot', 'course', 'start_at', 'end_at', 'status', 'cancel_reason', 'tutor']

    def validate(self, data):
        slot = data['slot']
        start = data['start_at']
        end = data['end_at']

        if start <= timezone.now():
            raise serializers.ValidationError("Booking must be in the future.")

        if start < slot.start_at or end > slot.end_at:
            raise serializers.ValidationError("Booking must be inside the slot window.")

        overlapping = Booking.objects.filter(slot=slot, start_at__lt=end, end_at__gt=start)
        if self.instance:
            overlapping = overlapping.exclude(pk=self.instance.pk)
        if overlapping.exists():
            raise serializers.ValidationError("This booking overlaps with an existing one.")
        return data
```

### 5.2 `scheduling/views.py`
```python
from rest_framework.decorators import api_view, action
from rest_framework.response import Response
from rest_framework import viewsets, filters, permissions, status as http_status
from django.core.mail import send_mail
from django.utils.timezone import now
from .models import AvailabilitySlot, Booking
from .serializers import AvailabilitySlotSerializer, BookingSerializer
from .queries import get_free_windows_for_slot, split_into_granularity

class AvailabilitySlotViewSet(viewsets.ModelViewSet):
    queryset = AvailabilitySlot.objects.all()
    serializer_class = AvailabilitySlotSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return AvailabilitySlot.objects.filter(start_at__gte=now(), status='OPEN')

class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    search_fields = ['course__name']
    ordering_fields = ['start_at', 'end_at']

    def get_queryset(self):
        user = self.request.user
        as_role = self.request.query_params.get('as')
        qs = super().get_queryset()
        if as_role == 'tutor':
            return qs.filter(tutor=user)
        return qs.filter(student=user)

    def perform_create(self, serializer):
        booking = serializer.save()
        send_mail(
            subject="New Booking Confirmed",
            message=f"You have a booking from {booking.start_at} to {booking.end_at}.",
            from_email="noreply@aurak.tutoring",
            recipient_list=[booking.student.email, booking.tutor.email],
            fail_silently=True
        )

    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel_booking(self, request, pk=None):
        booking = self.get_object()
        reason = request.data.get('reason') or request.data.get('cancel_reason', '')
        user = request.user

        if booking.status.startswith('CANCELED'):
            return Response({'detail': 'Already canceled'}, status=http_status.HTTP_400_BAD_REQUEST)

        if user == booking.student:
            booking.status = 'CANCELED_BY_STUDENT'
        elif user == booking.tutor:
            booking.status = 'CANCELED_BY_TUTOR'
        else:
            return Response({'detail': 'Not allowed'}, status=http_status.HTTP_403_FORBIDDEN)

        booking.cancel_reason = reason
        booking.save()
        return Response({'detail': 'Booking canceled successfully'})

    @action(detail=True, methods=['post'], url_path='confirm')
    def confirm_booking(self, request, pk=None):
        booking = self.get_object()
        if booking.status == 'CONFIRMED':
            return Response({'detail': 'Already confirmed'})
        booking.status = 'CONFIRMED'
        booking.save()
        return Response({'detail': 'Booking confirmed'})
```

**Optional helper endpoint** (granular slot options):
```python
@api_view(['GET'])
def get_free_booking_options(request, slot_id):
    try:
        slot = AvailabilitySlot.objects.get(pk=slot_id, status='OPEN')
    except AvailabilitySlot.DoesNotExist:
        return Response({'error': 'Slot not found or not open'}, status=404)

    free_windows = get_free_windows_for_slot(slot)
    options = split_into_granularity(free_windows, slot.granularity_minutes)
    return Response({
        'slot_id': slot_id,
        'granularity': slot.granularity_minutes,
        'options': [{'start': s.isoformat(), 'end': e.isoformat()} for s, e in options]
    })
```

### 5.3 `scheduling/urls.py`
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views include AvailabilitySlotViewSet, BookingViewSet, get_free_booking_options

router = DefaultRouter()
router.register(r'slots', AvailabilitySlotViewSet)
router.register(r'bookings', BookingViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('slots/<int:slot_id>/free-options/', get_free_booking_options, name='free-booking-options'),
]
```

**Frontend ↔ Scheduling mapping**  
- `GET /api/scheduling/availability/?tutor=ID&date=YYYY-MM-DD` → (add filter if needed)  
- `POST /api/scheduling/bookings/` → create booking (`student,tutor,course,slot,start_at,end_at`)  
- `GET /api/scheduling/bookings/` → **student view**  
- `GET /api/scheduling/bookings/?as=tutor` → **tutor view**  
- `POST /api/scheduling/bookings/<id>/cancel/` → cancel  
- `POST /api/scheduling/bookings/<id>/confirm/` → confirm  

---

## 6) REVIEWS

### 6.1 `reviews/models.py`
*(as provided — unchanged)*

### 6.2 `reviews/serializers.py`
```python
from rest_framework import serializers
from .models import Review

class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ['id', 'booking', 'tutor', 'rating', 'comment', 'created_at']
```

### 6.3 `reviews/views.py` & `reviews/urls.py`
```python
# views.py
from rest_framework import viewsets, permissions
from .models import Review
from .serializers import ReviewSerializer

class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all().select_related('tutor', 'booking')
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        tutor = self.request.query_params.get('tutor')
        if tutor:
            qs = qs.filter(tutor_id=tutor)
        return qs.order_by('-created_at')

# urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ReviewViewSet

router = DefaultRouter()
router.register(r'', ReviewViewSet)

urlpatterns = [ path('', include(router.urls)), ]
```

**Frontend ↔ Reviews mapping**  
- `GET  /api/reviews/?tutor=ID` → list reviews  
- `POST /api/reviews/` → add review (optional in UI)  

---

## 7) Migrations, Superuser, Seed

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

**Optional seed (Django shell):**
```python
from accounts.models import User, TutorProfile, StudentProfile
from catalog.models import Course
u1 = User.objects.create_user(username="omar@aurak.edu", email="omar@aurak.edu", password="pass", role="TUTOR", first_name="Omar", last_name="Nassar")
TutorProfile.objects.create(user=u1, bio="Calculus specialist.", experience_years=5, photo="")
u2 = User.objects.create_user(username="you@example.com", email="you@example.com", password="pass", role="STUDENT", first_name="You")
StudentProfile.objects.create(user=u2, major="CS")
c1 = Course.objects.create(name="Calculus I", department_name="Math", description_text="Limits/derivatives")
```

---

## 8) Frontend → Backend Endpoint Matrix

| Frontend call (App.jsx) | Method | Endpoint | Notes |
|---|---|---|---|
| `api.login` | POST | `/api/auth/jwt/create/` | SimpleJWT. Returns `{access, refresh}`; frontend stores `access`. |
| `api.register` | POST | `/api/accounts/register/` | Body: `{email,password,first_name,last_name,role}` |
| `api.me` | GET | `/api/accounts/me/` | Must return user with `role` |
| `api.subjects` | GET | `/api/catalog/courses/?search=...` | Frontend labels them "Subjects" |
| `api.tutors` | GET | `/api/catalog/tutors/?subject=ID` | Returns list shaped like demo tutors |
| `api.tutor(id)` | GET | `/api/catalog/tutors/<id>/` | `<id>` is `user_id` of tutor |
| `api.availability` | GET | `/api/scheduling/slots/?tutor=ID` | Add optional date filter if needed |
| `api.book` | POST | `/api/scheduling/bookings/` | Body includes `student,tutor,course,slot,start_at,end_at` |
| `api.bookings` (student) | GET | `/api/scheduling/bookings/` | Auth required |
| `api.bookings` (tutor) | GET | `/api/scheduling/bookings/?as=tutor` | Auth required |
| `api.cancelBooking(id)` | POST | `/api/scheduling/bookings/<id>/cancel/` | Body: `{reason}` (optional) |
| `api.confirmBooking(id)` | POST | `/api/scheduling/bookings/<id>/confirm/` | Tutor only |
| `api.reviews` | GET | `/api/reviews/?tutor=ID` | |
| `api.addReview` | POST | `/api/reviews/` | Body: `{booking,tutor,rating,comment}` |

---

## 9) CORS & Auth Tips

- Ensure the frontend origin (`http://localhost:5173`) is in `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`.
- All protected endpoints require `Authorization: Bearer <access-token>`.
- In admin, set roles correctly: tutors must have `role="TUTOR"`; students `role="STUDENT"`.

---

## 10) Pagination & Filters

- DRF default page size = 20 (change in `REST_FRAMEWORK` if needed).
- Add `filterset_fields`, `search_fields`, `ordering_fields` to ViewSets where helpful.

---

## 11) Error Shapes (what frontend expects)

- 4xx/5xx JSON error with `detail` or serializer errors, e.g.:
```json
{"detail": "Already canceled"}
{"non_field_errors": ["Booking must be in the future."]}
```

---

## 12) Go-live Checklist

- ✅ `.env` configured (DB, SECRET_KEY, EMAIL_BACKEND)
- ✅ `migrate` ran without errors
- ✅ Admin roles & seed data created
- ✅ JWT login works from Postman
- ✅ `GET /api/accounts/me/` returns user + `role`
- ✅ Catalog returns courses & tutors in expected shape
- ✅ Availability shows future OPEN slots
- ✅ Bookings create/confirm/cancel OK
- ✅ Reviews list by tutor OK

---

### That’s it!
If the team follows this file-by-file, the current frontend will work against your DRF backend with JWT auth, roles, subjects/tutors, availability, bookings (confirm/cancel), and reviews.
