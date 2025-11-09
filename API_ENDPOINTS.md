# API Endpoints Reference
## AURAK Tutoring Center Backend

Base URL: `http://127.0.0.1:8000`

---

## 🔐 Authentication

### Register New User
```http
POST /api/accounts/register/
Content-Type: application/json

{
  "username": "student1",
  "email": "student1@aurak.edu",
  "password": "SecurePass123!",
  "password2": "SecurePass123!",
  "first_name": "Ahmed",
  "last_name": "Ali",
  "role": "STUDENT",  // or "TUTOR"
  "gender": "MALE",   // optional: "MALE", "FEMALE", "OTHER"
  "phone": "+971501234567"  // optional
}
```

**Response:**
```json
{
  "user": {
    "id": 1,
    "username": "student1",
    "email": "student1@aurak.edu",
    "first_name": "Ahmed",
    "last_name": "Ali",
    "role": "STUDENT"
  },
  "message": "User registered successfully"
}
```

---

### Login
```http
POST /api/accounts/login/
Content-Type: application/json

{
  "username": "student1",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

---

### Get Current User
```http
GET /api/accounts/me/
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": 1,
  "username": "student1",
  "email": "student1@aurak.edu",
  "first_name": "Ahmed",
  "last_name": "Ali",
  "role": "STUDENT",
  "gender": "MALE",
  "phone": "+971501234567"
}
```

---

### Refresh Token
```http
POST /api/accounts/token/refresh/
Content-Type: application/json

{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

**Response:**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

---

## 📚 Catalog

### List Courses (Subjects)
```http
GET /api/catalog/courses/
GET /api/catalog/courses/?search=calculus
```

**Response:**
```json
[
  {
    "id": 1,
    "code": "MATH101",
    "name": "Calculus I",
    "department": "Mathematics"
  }
]
```

---

### List Tutors
```http
GET /api/catalog/tutors/
GET /api/catalog/tutors/?subject=5  // Filter by course ID
```

**Response:**
```json
[
  {
    "id": 101,
    "name": "Omar Nassar",
    "email": "omar@aurak.edu",
    "bio": "Calculus specialist and exam coach.",
    "avatar_url": "https://...",
    "avg_rating": "4.80",
    "experience_years": 3
  }
]
```

---

### Get Tutor Detail
```http
GET /api/catalog/tutors/101/
```

**Response:**
```json
{
  "id": 101,
  "name": "Omar Nassar",
  "email": "omar@aurak.edu",
  "bio": "Calculus specialist and exam coach.",
  "avatar_url": "https://...",
  "avg_rating": "4.80",
  "experience_years": 3
}
```

---

### List Languages
```http
GET /api/catalog/languages/
```

**Response:**
```json
[
  {
    "id": 1,
    "name": "English"
  },
  {
    "id": 2,
    "name": "Arabic"
  }
]
```

---

## 📅 Scheduling

### List Availability Slots
```http
GET /api/scheduling/slots/
GET /api/scheduling/slots/?tutor=101
GET /api/scheduling/slots/?status=OPEN
```

**Response:**
```json
[
  {
    "id": 1,
    "tutor": 101,
    "start_at": "2025-11-09T10:00:00Z",
    "end_at": "2025-11-09T11:00:00Z",
    "status": "OPEN",
    "granularity_minutes": 15
  }
]
```

---

### Get Free Booking Options
```http
GET /api/scheduling/slots/1/free-options/
```

**Response:**
```json
{
  "slot_id": 1,
  "start_at": "2025-11-09T10:00:00Z",
  "end_at": "2025-11-09T11:00:00Z",
  "free_intervals": [
    {
      "start": "2025-11-09T10:00:00Z",
      "end": "2025-11-09T10:15:00Z"
    },
    {
      "start": "2025-11-09T10:15:00Z",
      "end": "2025-11-09T10:30:00Z"
    }
  ]
}
```

---

### Create Booking
```http
POST /api/scheduling/bookings/
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "tutor": 101,
  "course": 5,
  "slot": 1,
  "start_at": "2025-11-09T10:00:00Z",
  "end_at": "2025-11-09T10:30:00Z"
}
```

**Response:**
```json
{
  "id": 9001,
  "student": 1,
  "tutor": 101,
  "course": 5,
  "slot": 1,
  "start_at": "2025-11-09T10:00:00Z",
  "end_at": "2025-11-09T10:30:00Z",
  "status": "CONFIRMED",
  "created_at": "2025-11-08T15:30:00Z"
}
```

---

### List My Bookings
```http
GET /api/scheduling/bookings/
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "id": 9001,
    "student": 1,
    "tutor": 101,
    "course": 5,
    "slot": 1,
    "start_at": "2025-11-09T10:00:00Z",
    "end_at": "2025-11-09T10:30:00Z",
    "status": "CONFIRMED"
  }
]
```

---

### Cancel Booking
```http
POST /api/scheduling/bookings/9001/cancel/
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "reason": "Schedule conflict"
}
```

---

## ⭐ Reviews

### List Reviews
```http
GET /api/reviews/reviews/
GET /api/reviews/reviews/?tutor=101
```

**Response:**
```json
[
  {
    "id": 1,
    "booking": 9001,
    "tutor": 101,
    "rating": 5,
    "comment": "Super helpful! Clear steps and tips.",
    "created_at": "2025-11-08T10:00:00Z"
  }
]
```

---

### Create Review
```http
POST /api/reviews/reviews/
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "booking": 9001,
  "tutor": 101,
  "rating": 5,
  "comment": "Excellent tutor!"
}
```

**Response:**
```json
{
  "id": 2,
  "booking": 9001,
  "tutor": 101,
  "rating": 5,
  "comment": "Excellent tutor!",
  "created_at": "2025-11-08T16:00:00Z"
}
```

---

## 🔑 Authentication Headers

For all protected endpoints, include the JWT token:

```http
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc...
```

---

## 🛠️ Testing with cURL

### Register
```bash
curl -X POST http://127.0.0.1:8000/api/accounts/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "test1",
    "email": "test1@aurak.edu",
    "password": "Test123456!",
    "password2": "Test123456!",
    "first_name": "Test",
    "last_name": "User",
    "role": "STUDENT"
  }'
```

### Login
```bash
curl -X POST http://127.0.0.1:8000/api/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "test1",
    "password": "Test123456!"
  }'
```

### Get Current User
```bash
curl -X GET http://127.0.0.1:8000/api/accounts/me/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 📝 Notes

- **Token Lifetime:** Access tokens expire after 5 hours
- **Refresh Tokens:** Valid for 1 day
- **CORS:** Frontend at `http://localhost:5173` is whitelisted
- **Permissions:** Most read endpoints are public, write endpoints require authentication

---

## 🐛 Debugging

### Check if backend is running:
```bash
curl http://127.0.0.1:8000/api/catalog/courses/
```

### Check CORS:
Open browser console on `http://localhost:5173` and check for CORS errors

### Test JWT:
1. Login and copy the `access` token
2. Use it in Authorization header for protected endpoints
3. If you get 401, token may have expired—login again

---

**Last Updated:** November 8, 2025
