# AURAK Tutoring Center - System Architecture

## 🏗️ High-Level Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER (Frontend)                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                    React 19 + Vite SPA                          │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │    │
│  │  │   UI Layer   │  │  State Mgmt  │  │  Routing     │        │    │
│  │  │              │  │              │  │              │        │    │
│  │  │ • Tailwind   │  │ • React      │  │ • React      │        │    │
│  │  │   CSS        │  │   Hooks      │  │   Router     │        │    │
│  │  │ • Lucide     │  │ • Local      │  │   DOM v7     │        │    │
│  │  │   Icons      │  │   Storage    │  │              │        │    │
│  │  │ • Framer     │  │   (JWT)      │  │              │        │    │
│  │  │   Motion     │  │              │  │              │        │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘        │    │
│  │                                                                  │    │
│  │  ┌──────────────────────────────────────────────────────┐      │    │
│  │  │         3D Visualization (Three.js)                   │      │    │
│  │  │  • @react-three/fiber                                │      │    │
│  │  │  • @react-three/drei                                 │      │    │
│  │  │  • Hero3D Component (Landing Page)                    │      │    │
│  │  └──────────────────────────────────────────────────────┘      │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                           │
│                              ↕ HTTP/REST                                 │
│                        (JSON, JWT Bearer Auth)                           │
└─────────────────────────────────────────────────────────────────────────┘
                                      ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                       APPLICATION LAYER (Backend)                        │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │              Django 5.1 + Django REST Framework                 │    │
│  │                                                                  │    │
│  │  ┌──────────────────────────────────────────────────────────┐  │    │
│  │  │                   API ENDPOINTS                           │  │    │
│  │  │                                                            │  │    │
│  │  │  /api/accounts/       - User Auth & Profiles             │  │    │
│  │  │  /api/catalog/        - Courses, Tutors, Stats           │  │    │
│  │  │  /api/scheduling/     - Bookings, Availability           │  │    │
│  │  │  /api/reviews/        - Reviews & Ratings                │  │    │
│  │  └──────────────────────────────────────────────────────────┘  │    │
│  │                                                                  │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │    │
│  │  │    Auth      │  │  Serializers │  │   Views      │        │    │
│  │  │              │  │              │  │              │        │    │
│  │  │ • JWT Tokens │  │ • DRF        │  │ • APIView    │        │    │
│  │  │ • Simple JWT │  │ • Validation │  │ • ViewSets   │        │    │
│  │  │ • Permissions│  │              │  │ • Filters    │        │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘        │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                           │
└─────────────────────────────────────────────────────────────────────────┘
                                      ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                         BUSINESS LOGIC LAYER                             │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                      Django Apps (Modules)                      │    │
│  │                                                                  │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │    │
│  │  │   accounts   │  │   catalog    │  │  scheduling  │        │    │
│  │  │              │  │              │  │              │        │    │
│  │  │ • User Model │  │ • Course     │  │ • Booking    │        │    │
│  │  │ • Student    │  │ • Language   │  │ • Availability│       │    │
│  │  │   Profile    │  │ • Teaches    │  │   Slot       │        │    │
│  │  │ • Tutor      │  │              │  │ • Weekly     │        │    │
│  │  │   Profile    │  │              │  │   Availability│       │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘        │    │
│  │                                                                  │    │
│  │  ┌──────────────┐  ┌──────────────────────────────────┐        │    │
│  │  │   reviews    │  │   Management Commands            │        │    │
│  │  │              │  │                                  │        │    │
│  │  │ • Review     │  │ • generate_weekly_slots          │        │    │
│  │  │ • Rating     │  │   (Automated slot creation)      │        │    │
│  │  │   Aggregation│  │                                  │        │    │
│  │  └──────────────┘  └──────────────────────────────────┘        │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                           │
└─────────────────────────────────────────────────────────────────────────┘
                                      ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                          DATA LAYER (Database)                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                    PostgreSQL Database                          │    │
│  │                                                                  │    │
│  │  ┌──────────────────────────────────────────────────────────┐  │    │
│  │  │                     Core Tables                           │  │    │
│  │  │                                                            │  │    │
│  │  │  • accounts_user                (Users)                   │  │    │
│  │  │  • accounts_studentprofile      (Student Details)         │  │    │
│  │  │  • accounts_tutorprofile        (Tutor Details)           │  │    │
│  │  │  • catalog_course               (Subjects/Courses)        │  │    │
│  │  │  • catalog_language             (Languages)               │  │    │
│  │  │  • catalog_teaches              (Tutor-Course mapping)    │  │    │
│  │  │  • scheduling_weeklyavailability (Recurring schedule)     │  │    │
│  │  │  • scheduling_availabilityslot  (Time slots)              │  │    │
│  │  │  • scheduling_booking           (Session bookings)        │  │    │
│  │  │  • reviews_review               (Reviews & Ratings)       │  │    │
│  │  └──────────────────────────────────────────────────────────┘  │    │
│  │                                                                  │    │
│  │  Relationships:                                                  │    │
│  │  • User (1) ──→ (1) StudentProfile/TutorProfile                │    │
│  │  • Tutor (1) ──→ (N) Teaches ──→ (N) Course                    │    │
│  │  • Tutor (1) ──→ (N) AvailabilitySlot                          │    │
│  │  • Student (1) ──→ (N) Booking ──→ (1) AvailabilitySlot        │    │
│  │  • Booking (1) ──→ (0-1) Review ──→ (1) Tutor                  │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                           │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔐 Authentication Flow

```
┌─────────────┐                                    ┌─────────────┐
│   Client    │                                    │   Backend   │
│  (React)    │                                    │   (Django)  │
└──────┬──────┘                                    └──────┬──────┘
       │                                                  │
       │  1. POST /api/accounts/register/                │
       │     { email, password, role, ... }              │
       ├────────────────────────────────────────────────→│
       │                                                  │
       │  2. User created, JWT tokens returned           │
       │     { access, refresh }                         │
       │←────────────────────────────────────────────────┤
       │                                                  │
       │  3. Store tokens in localStorage                │
       │                                                  │
       │  4. POST /api/accounts/login/                   │
       │     { email, password }                         │
       ├────────────────────────────────────────────────→│
       │                                                  │
       │  5. JWT tokens returned                         │
       │     { access, refresh }                         │
       │←────────────────────────────────────────────────┤
       │                                                  │
       │  6. Authenticated requests:                     │
       │     Authorization: Bearer <access_token>        │
       ├────────────────────────────────────────────────→│
       │                                                  │
       │  7. Token refresh (when expired):               │
       │     POST /api/accounts/token/refresh/           │
       │     { refresh }                                 │
       ├────────────────────────────────────────────────→│
       │                                                  │
       │  8. New access token                            │
       │     { access }                                  │
       │←────────────────────────────────────────────────┤
       │                                                  │
```

---

## 📅 Booking Flow

```
┌─────────┐         ┌─────────┐         ┌───────────┐         ┌─────────┐
│ Student │         │ Frontend│         │  Backend  │         │Database │
└────┬────┘         └────┬────┘         └─────┬─────┘         └────┬────┘
     │                   │                    │                     │
     │ 1. Browse Tutors  │                    │                     │
     ├──────────────────→│                    │                     │
     │                   │  GET /api/catalog/tutors/              │
     │                   ├───────────────────→│                     │
     │                   │                    │  SELECT * FROM...  │
     │                   │                    ├────────────────────→│
     │                   │  Tutor list ←──────┤                     │
     │                   │←───────────────────┤                     │
     │  Display tutors   │                    │                     │
     │←──────────────────┤                    │                     │
     │                   │                    │                     │
     │ 2. Select tutor   │                    │                     │
     │   & view slots    │                    │                     │
     ├──────────────────→│                    │                     │
     │                   │  GET /api/scheduling/availability/      │
     │                   ├───────────────────→│                     │
     │                   │                    │  Query available   │
     │                   │                    │  slots (OPEN)      │
     │                   │                    ├────────────────────→│
     │                   │  Available slots   │                     │
     │                   │←───────────────────┤                     │
     │  Show calendar    │                    │                     │
     │←──────────────────┤                    │                     │
     │                   │                    │                     │
     │ 3. Select slot    │                    │                     │
     │   & book session  │                    │                     │
     ├──────────────────→│                    │                     │
     │                   │  POST /api/scheduling/bookings/         │
     │                   │  { tutor, slot, course, start_at... }   │
     │                   ├───────────────────→│                     │
     │                   │                    │  Validation:       │
     │                   │                    │  • Slot available? │
     │                   │                    │  • No overlap?     │
     │                   │                    │  • Valid times?    │
     │                   │                    │                     │
     │                   │                    │  CREATE booking    │
     │                   │                    ├────────────────────→│
     │                   │                    │                     │
     │                   │                    │  UPDATE slot status│
     │                   │                    ├────────────────────→│
     │                   │  Booking created   │                     │
     │                   │←───────────────────┤                     │
     │  Confirmation     │                    │                     │
     │←──────────────────┤                    │                     │
     │                   │                    │                     │
     │ 4. View dashboard │                    │                     │
     ├──────────────────→│                    │                     │
     │                   │  GET /api/scheduling/bookings/          │
     │                   ├───────────────────→│                     │
     │                   │                    │  Query user's      │
     │                   │                    │  bookings          │
     │                   │                    ├────────────────────→│
     │                   │  Booking list      │                     │
     │                   │←───────────────────┤                     │
     │  Display calendar │                    │                     │
     │  with bookings    │                    │                     │
     │←──────────────────┤                    │                     │
     │                   │                    │                     │
```

---

## 🗂️ Data Model (Entity Relationship Diagram)

```
┌─────────────────────┐
│       User          │
│─────────────────────│
│ id (PK)             │
│ username            │
│ email               │
│ password (hashed)   │
│ first_name          │
│ last_name           │
│ role (STUDENT/TUTOR)│
│ gender              │
│ phone               │
└──────┬──────────────┘
       │
       ├────────────────────────────┐
       │                            │
       │ 1                          │ 1
       ▼                            ▼
┌─────────────────┐         ┌─────────────────┐
│ StudentProfile  │         │  TutorProfile   │
│─────────────────│         │─────────────────│
│ user (PK, FK)   │         │ user (PK, FK)   │
│ major           │         │ bio             │
└─────────────────┘         │ experience_years│
                            │ photo           │
                            │ rating_avg      │
                            │ rating_count    │
                            └────┬────────────┘
                                 │
                                 │ 1
                                 │
                                 │ N
                          ┌──────▼──────────┐
                          │    Teaches      │
                          │─────────────────│
                          │ id (PK)         │
                          │ tutor (FK)      │
                          │ course (FK)     │
                          └──────┬──────────┘
                                 │ N
                                 │
                                 │ 1
                          ┌──────▼──────────┐
                          │     Course      │
                          │─────────────────│
                          │ id (PK)         │
                          │ code            │
                          │ name            │
                          │ department      │
                          └─────────────────┘


┌─────────────────────────┐
│   WeeklyAvailability    │
│─────────────────────────│
│ id (PK)                 │
│ tutor (FK) ─────────────┼─→ User (TUTOR)
│ day_of_week             │
│ start_time              │
│ end_time                │
└─────────────────────────┘
         │
         │ Generates
         ▼
┌─────────────────────────┐
│   AvailabilitySlot      │
│─────────────────────────│
│ id (PK)                 │
│ tutor (FK) ─────────────┼─→ User (TUTOR)
│ start_at                │
│ end_at                  │
│ status (OPEN/CANCELED)  │
│ granularity_minutes     │
└──────┬──────────────────┘
       │ 1
       │
       │ N
┌──────▼──────────────────┐
│       Booking           │
│─────────────────────────│
│ id (PK)                 │
│ student (FK) ───────────┼─→ User (STUDENT)
│ tutor (FK) ─────────────┼─→ User (TUTOR)
│ slot (FK)               │
│ course (FK) ────────────┼─→ Course
│ start_at                │
│ end_at                  │
│ status (CONFIRMED/      │
│         CANCELED/       │
│         PENDING)        │
│ notes                   │
│ cancellation_reason     │
│ created_at              │
└──────┬──────────────────┘
       │ 1
       │
       │ 0-1
┌──────▼──────────────────┐
│       Review            │
│─────────────────────────│
│ id (PK)                 │
│ booking (FK, unique)    │
│ tutor (FK) ─────────────┼─→ User (TUTOR)
│ rating (1-5)            │
│ comment                 │
│ created_at              │
└─────────────────────────┘
```

---

## 🎨 Frontend Component Hierarchy

```
App.jsx (Root)
│
├── Shell (Layout wrapper)
│   ├── Navigation
│   ├── Theme Toggle (Dark/Light mode)
│   └── User Menu
│
├── Routes (React Router)
│   │
│   ├── / (Home)
│   │   ├── Hero3D (Three.js 3D scene)
│   │   ├── StatsCounters (Live data)
│   │   ├── Recent Reviews
│   │   └── Feature Cards
│   │
│   ├── /login
│   │   └── AuthCard (Login form)
│   │
│   ├── /register
│   │   └── AuthCard (Registration form)
│   │
│   ├── /tutors
│   │   ├── TutorCard (List of tutors)
│   │   └── Recommended Tutors Section
│   │
│   ├── /tutors/:id
│   │   ├── Tutor Details
│   │   ├── BookingWidget
│   │   └── ReviewsList (with names)
│   │
│   ├── /catalog
│   │   └── Subject Cards
│   │
│   ├── /schedule
│   │   └── BookingWidget
│   │
│   ├── /reviews
│   │   └── ReviewsList (anonymous)
│   │
│   ├── /dashboard/student (StudentDashboard)
│   │   ├── Weekly Calendar Grid
│   │   ├── Booking Cards (with cancel)
│   │   ├── Stats (Total, This Week, Confirmed)
│   │   └── Cancel Modal
│   │
│   ├── /dashboard/tutor (TutorDashboard)
│   │   ├── Weekly Calendar Grid
│   │   ├── Availability Slots
│   │   ├── Bookings (color-coded by duration)
│   │   ├── Stats (Available Slots, Total Bookings)
│   │   └── Cancel Modal (with reason required)
│   │
│   └── /account
│       ├── Profile Editor
│       ├── Avatar Upload
│       ├── Tutor Bio (if tutor)
│       └── BookingsTable
│
└── Shared Components
    ├── Card
    ├── RoleBadge
    ├── AlertModal
    ├── BookingWidget
    ├── ReviewsList
    └── TutorCard
```

---

## 🔄 State Management

### Client-Side State (React Hooks)
```javascript
// Authentication
- localStorage: JWT tokens (access, refresh)
- useState: user, isLoggedIn

// UI State
- useState: theme (dark/light)
- useState: modal states (cancel, booking)
- useState: loading states
- useState: form data

// Data Fetching
- useEffect: API calls on mount/dependency change
- useState: fetched data (tutors, bookings, reviews)
```

### Server-Side State (Database)
```
PostgreSQL → Django ORM → DRF Serializers → JSON API
```

---

## 🔌 API Endpoints

### Authentication (`/api/accounts/`)
```
POST   /register/           - Create new user
POST   /login/              - Get JWT tokens
POST   /token/refresh/      - Refresh access token
GET    /me/                 - Get current user info
PATCH  /me/                 - Update user profile
```

### Catalog (`/api/catalog/`)
```
GET    /subjects/           - List all courses/subjects
GET    /subjects/?search=   - Search subjects
GET    /tutors/             - List all tutors
GET    /tutors/?subject=    - Filter tutors by subject
GET    /tutors/:id/         - Get tutor details
GET    /stats/              - Get live statistics (tutors, sessions, subjects)
```

### Scheduling (`/api/scheduling/`)
```
GET    /availability/              - List available slots
GET    /availability/?tutor=&date= - Filter slots by tutor/date
POST   /bookings/                  - Create new booking
GET    /bookings/                  - List user's bookings
GET    /bookings/?as=student       - Student's bookings
GET    /bookings/?as=tutor         - Tutor's bookings
PATCH  /bookings/:id/              - Update booking (cancel)
```

### Reviews (`/api/reviews/`)
```
GET    /                    - List all reviews
GET    /?tutor=             - Reviews for specific tutor
POST   /                    - Create review (after session)
```

---

## 🛡️ Security Features

### Authentication & Authorization
- **JWT (JSON Web Tokens)** for stateless authentication
- **Access tokens** (short-lived, ~5 min)
- **Refresh tokens** (long-lived, ~1 day)
- **Role-based access** (Student, Tutor, Admin)
- **Password hashing** (Django's built-in PBKDF2)

### API Security
- **CORS** enabled for frontend domain
- **CSRF protection** (Django middleware)
- **Input validation** (DRF serializers)
- **SQL injection prevention** (Django ORM)
- **XSS prevention** (React's automatic escaping)

### Business Logic Security
- **Booking validation**: No overlapping sessions
- **Time validation**: Can't book past sessions
- **Cancellation logic**: Completed sessions can't be cancelled
- **Permission checks**: Users can only access their own data

---

## 🎯 Key Features Implementation

### 1. Real-Time Statistics
```
Frontend: StatsCounters component
         ↓ fetch on mount
Backend:  /api/catalog/stats/
         ↓ aggregation query
Database: COUNT queries on User, Booking, Course
```

### 2. Anonymous Reviews
```
Frontend: ReviewsList component with showNames prop
         • showNames={false} (default) → "Anonymous"
         • showNames={true} (tutor profile) → Display student name
```

### 3. Recommended Tutors
```
Frontend: Calculate highestRating from tutors array
         Filter tutors with avg_rating === highestRating
         Display in separate section with Star icon
```

### 4. Calendar Views
- **Student Dashboard**: View booked sessions in weekly grid
- **Tutor Dashboard**: View availability + bookings with duration color-coding
- **Time handling**: UTC for dates, local time for matching
- **Past session detection**: Disable cancellation for completed sessions

### 5. Booking System
- **Slot generation**: Management command creates weekly slots
- **Granularity**: 15-minute increments
- **Duration options**: 15, 30, 45, 60 minutes
- **Status tracking**: OPEN → CONFIRMED → COMPLETED/CANCELED
- **Email notifications**: Sent to all participants

### 6. Rating System
- **Automatic aggregation**: Review save/delete triggers rating recalculation
- **Stored averages**: Cached in TutorProfile for fast queries
- **5-star display**: Lucide-react Star components

---

## 🚀 Deployment Architecture

```
Development:
┌─────────────────┐         ┌─────────────────┐
│   Vite Dev      │         │  Django         │
│   Server        │ ←───→   │  Runserver      │
│   (Port 5173)   │         │  (Port 8000)    │
└─────────────────┘         └─────────────────┘
        ↓                           ↓
   Live Reload              Hot Reload (Django)
        ↓                           ↓
   PostgreSQL (localhost:5432)


Production (Suggested):
┌─────────────────┐
│   CDN/Nginx     │  ← Static files (React build)
│   (Frontend)    │
└────────┬────────┘
         │
         ▼ API calls
┌─────────────────┐
│   Gunicorn +    │  ← Django app
│   Nginx         │
│   (Backend)     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   PostgreSQL    │  ← Database
│   (Cloud)       │
└─────────────────┘
```

---

## 📦 Technology Stack Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19 | UI framework |
| | Vite | Build tool & dev server |
| | Tailwind CSS | Utility-first styling |
| | React Router DOM v7 | Client-side routing |
| | Framer Motion | Animations |
| | Three.js | 3D graphics |
| | Lucide React | Icon library |
| **Backend** | Django 5.1 | Web framework |
| | Django REST Framework | API building |
| | SimpleJWT | JWT authentication |
| | django-cors-headers | CORS handling |
| | django-filter | Query filtering |
| **Database** | PostgreSQL | Relational database |
| | psycopg2-binary | PostgreSQL adapter |
| **DevOps** | Git | Version control |
| | python-environ | Environment variables |
| | pip | Python package manager |
| | npm | Node package manager |

---

## 🔧 Configuration Files

```
Root Directory
│
├── config/
│   ├── settings.py          - Django configuration
│   ├── urls.py              - Main URL routing
│   └── wsgi.py / asgi.py    - WSGI/ASGI entry points
│
├── frontend/
│   ├── vite.config.js       - Vite configuration
│   ├── tailwind.config.js   - Tailwind CSS config
│   ├── postcss.config.js    - PostCSS config
│   ├── package.json         - Frontend dependencies
│   └── .eslintrc            - ESLint rules
│
├── requirements.txt         - Python dependencies
├── manage.py               - Django CLI
└── .env                    - Environment variables
                              (SECRET_KEY, DATABASE_URL, DEBUG)
```

---

## 📊 Performance Considerations

### Frontend Optimization
- **Code splitting**: React Router lazy loading
- **Image optimization**: Dicebear avatars (SVG)
- **CSS purging**: Tailwind removes unused styles
- **Lazy loading**: Components load on demand

### Backend Optimization
- **Database indexing**: Foreign keys, unique constraints
- **Query optimization**: select_related, prefetch_related
- **Caching**: Rating averages stored in TutorProfile
- **Pagination**: DRF pagination for large datasets

### Database Optimization
- **Indexes**: On frequently queried fields (tutor_id, student_id, start_at)
- **Constraints**: Prevent duplicate bookings, ensure data integrity
- **Aggregation**: Pre-calculated statistics

---

## 🧪 Testing Strategy

### Frontend Testing (Suggested)
```javascript
// Component testing: React Testing Library
// E2E testing: Cypress or Playwright
// Snapshot testing: Jest
```

### Backend Testing
```python
# Unit tests: Django TestCase
# API tests: DRF APITestCase
# Integration tests: Database transactions
```

---

## 📝 Future Enhancements

1. **Real-time notifications**: WebSockets for instant booking updates
2. **Email system**: Confirmation & reminder emails
3. **Payment integration**: Stripe/PayPal for session fees
4. **Chat system**: In-app messaging between students & tutors
5. **Video conferencing**: Integrated video calls (Zoom/Jitsi)
6. **Mobile app**: React Native version
7. **Admin panel**: Enhanced Django admin for management
8. **Analytics dashboard**: Insights on usage, popular subjects
9. **Recommendation engine**: AI-powered tutor matching
10. **Calendar sync**: Google Calendar / iCal integration

---

## 🎓 Development Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 13+

### Backend Setup
```bash
cd aurak-tutoring-center
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Access
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/api/
- Admin Panel: http://localhost:8000/admin/

---

**Document Version**: 1.0  
**Last Updated**: November 19, 2025  
**Prepared for**: AURAK Software Engineering Fall 2025
