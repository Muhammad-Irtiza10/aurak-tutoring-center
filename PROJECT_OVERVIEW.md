1# AURAK Tutoring Center - Project Overview
*A simple guide for everyone on the team*

## 🎯 What is this project?

This is a web application that helps students find tutors and book tutoring sessions at AURAK. Students can browse tutors, book sessions, and leave reviews. Tutors can set their availability and manage bookings.

---

## 🖥️ Frontend (What users see and interact with)

### Technology Stack

#### **React 19**
- **What it is:** A JavaScript library for building user interfaces
- **Why we use it:** Makes it easy to build interactive web pages with reusable components
- **Example:** Every page you see (login, dashboard, tutor list) is built with React

#### **Vite**
- **What it is:** A build tool and development server
- **Why we use it:** Makes development faster - changes appear instantly in the browser
- **How it works:** Runs on `localhost:5173` during development

#### **Tailwind CSS**
- **What it is:** A styling framework
- **Why we use it:** Instead of writing custom CSS, we use pre-made classes like `bg-blue-500` or `rounded-lg`
- **Example:** `<button className="bg-blue-500 text-white rounded-lg px-4 py-2">` creates a nice blue button

#### **Three.js**
- **What it is:** A 3D graphics library
- **Why we use it:** Creates the animated 3D visualization on the homepage
- **Libraries used:** 
  - `@react-three/fiber` - Makes Three.js work with React
  - `@react-three/drei` - Provides ready-to-use 3D components

#### **React Router v7**
- **What it is:** Navigation system for the app
- **Why we use it:** Handles different pages (routes) like `/login`, `/tutors`, `/dashboard`
- **How it works:** Changes pages without reloading the browser

#### **Lucide Icons**
- **What it is:** A collection of icons
- **Why we use it:** Adds nice icons throughout the app (calendar icons, user icons, etc.)

#### **Framer Motion**
- **What it is:** Animation library
- **Why we use it:** Creates smooth animations when elements appear or change

### How the Frontend Works

1. **User opens the website** → Browser loads React app from Vite
2. **User clicks around** → React Router changes pages without reloading
3. **User logs in** → App sends request to backend, receives JWT token
4. **App stores token** → Saved in browser's localStorage
5. **User views data** → App sends requests to backend with token attached
6. **Backend responds** → App displays the data in a nice format

---

## ⚙️ Backend (The brain of the application)

### Technology Stack

#### **Django 5.1**
- **What it is:** A Python web framework
- **Why we use it:** Handles all the business logic, database operations, and API endpoints
- **Example:** When a student books a session, Django processes the request

#### **Django REST Framework (DRF)**
- **What it is:** An extension for Django
- **Why we use it:** Makes it easy to create APIs that send/receive JSON data
- **What it does:** Converts Python data to JSON format that the frontend can understand

#### **PostgreSQL**
- **What it is:** A database system
- **Why we use it:** Stores all data (users, bookings, reviews, courses)
- **Location:** Runs on port 5432 locally, separate server in production

#### **djangorestframework-simplejwt**
- **What it is:** A JWT authentication library
- **Why we use it:** Provides secure token-based authentication
- **What we added:** This is NOT built into Django - we specifically installed and configured it
- **How it works:** 
  - Student logs in → Backend generates two tokens (access & refresh)
  - Frontend stores tokens → Sends access token with every request
  - Backend verifies token → Allows or denies access

### Backend Structure (Apps)

#### **1. accounts app**
- **Purpose:** Manages users, login, registration
- **Key files:**
  - `models.py` - Defines User, StudentProfile, TutorProfile
  - `views.py` - Handles login, register, user profile endpoints
  - `serializers.py` - Converts data between Python and JSON
  - `urls.py` - Maps URLs to functions (e.g., `/api/accounts/login/`)

#### **2. catalog app**
- **Purpose:** Manages courses, languages, and what tutors teach
- **Key files:**
  - `models.py` - Defines Course, Language, Teaches
  - `views.py` - Provides lists of tutors, courses, languages
  - `serializers.py` - Formats data for frontend

#### **3. scheduling app**
- **Purpose:** Handles availability slots and bookings
- **Key files:**
  - `models.py` - Defines Booking, AvailabilitySlot, WeeklyAvailability
  - `views.py` - Create/view/cancel bookings, manage availability
  - `services.py` - Business logic for booking validation
  - `queries.py` - Database queries for efficient data retrieval

#### **4. reviews app**
- **Purpose:** Manages tutor reviews and ratings
- **Key files:**
  - `models.py` - Defines Review
  - `views.py` - Submit/view reviews
  - `serializers.py` - Formats review data

---

## 🔗 How Frontend & Backend Connect

### The Connection Flow

```
Frontend (React)  ←→  Backend (Django)  ←→  Database (PostgreSQL)
   Port 5173            Port 8000              Port 5432
```

### Step-by-Step Connection Process

#### **1. User Registers/Logs In**
```
Frontend                          Backend
   |                                 |
   |  POST /api/accounts/login/      |
   |  {email, password}           →  |
   |                                 | - Verify credentials
   |                                 | - Generate JWT tokens
   |  {access: "token", refresh}  ←  |
   |                                 |
   |  Store in localStorage          |
```

#### **2. Making Authenticated Requests**
```
Frontend                                Backend
   |                                       |
   |  GET /api/scheduling/bookings/        |
   |  Authorization: Bearer <token>     →  |
   |                                       | - Verify token
   |                                       | - Check token expiration
   |                                       | - Identify user
   |                                       | - Query database
   |  JSON: [{bookings...}]             ←  |
```

#### **3. API Request Function (in App.jsx)**
Every API call uses this pattern:
```javascript
async function request(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };
  
  // Automatically add JWT token if user is logged in
  if (localStorage.token) {
    headers.Authorization = `Bearer ${localStorage.token}`;
  }
  
  const response = await fetch(`http://localhost:8000${endpoint}`, {
    ...options,
    headers,
  });
  
  return response.json();
}
```

### Key Endpoints

| Endpoint | Method | Purpose | Who Can Access |
|----------|--------|---------|----------------|
| `/api/accounts/login/` | POST | User login | Everyone |
| `/api/accounts/register/` | POST | Create account | Everyone |
| `/api/accounts/me/` | GET | Get current user info | Logged-in users |
| `/api/catalog/tutors/` | GET | List all tutors | Everyone |
| `/api/scheduling/bookings/` | GET/POST | View/create bookings | Logged-in users |
| `/api/scheduling/availability/` | GET | View tutor availability | Everyone |
| `/api/reviews/` | GET/POST | View/submit reviews | Everyone/Students |

---

## 🔒 Security & Authentication

### How JWT Tokens Work (Simple Explanation)

Think of JWT tokens like a **movie theater wristband**:

1. **Login = Buying a ticket**
   - You show your ID (email & password)
   - Theater gives you a wristband (JWT token)

2. **Using the app = Entering different rooms**
   - You show your wristband at each door
   - Security checks if it's valid and not expired
   - If valid, you can enter

3. **Token expires = Wristband expires**
   - Access token lasts 5 minutes
   - Refresh token lasts 1 day
   - After expiration, you need a new token

### What Happens Behind the Scenes

```
1. Student enters email + password
   ↓
2. Django checks if credentials are correct
   ↓
3. Django generates two tokens:
   - Access token (short-lived, 5 min)
   - Refresh token (long-lived, 1 day)
   ↓
4. Frontend stores both tokens in localStorage
   ↓
5. Every API request includes: Authorization: Bearer <access_token>
   ↓
6. Django verifies token on each request
   ↓
7. If token expired, use refresh token to get new access token
```

### User Interaction

**What users see:**
- Login form with email/password
- Stay logged in for their session
- Automatic logout after inactivity

**What users DON'T see:**
- JWT tokens being generated
- Tokens being sent with each request
- Token refresh happening automatically

---

## 📦 Installation & Setup

### Required Tools

1. **Python 3.10+** - For Django backend
2. **Node.js 18+** - For React frontend
3. **PostgreSQL 13+** - For database
4. **Git** - For version control

### Backend Setup
```bash
# Install Python dependencies
pip install -r requirements.txt

# Set up database
python manage.py migrate

# Create admin user
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

### Frontend Setup
```bash
# Navigate to frontend folder
cd frontend

# Install Node.js dependencies
npm install

# Run development server
npm run dev
```

---

## 📊 Data Flow Example: Booking a Session

Let's follow what happens when a student books a tutoring session:

### Step 1: Student Views Tutors
```
Frontend → GET /api/catalog/tutors/
Backend → Query database for tutors
Backend → Return JSON: [{id: 1, name: "Ali", rating: 4.5}, ...]
Frontend → Display tutor cards
```

### Step 2: Student Clicks "Book"
```
Frontend → GET /api/scheduling/availability/?tutor=1&date=2025-11-20
Backend → Query available slots for that tutor and date
Backend → Return JSON: [{id: 10, start_at: "10:00", end_at: "11:00"}, ...]
Frontend → Display calendar with available times
```

### Step 3: Student Selects Time & Course
```
Frontend → User fills form (slot, course, duration)
Frontend → Calculate end time
Frontend → POST /api/scheduling/bookings/
           Body: {tutor: 1, slot: 10, course: 5, start_at: "10:00", end_at: "10:30"}
```

### Step 4: Backend Validation
```
Backend checks:
  ✓ Is slot still available?
  ✓ No time overlap with other bookings?
  ✓ Valid course for this tutor?
  ✓ End time within slot boundaries?
```

### Step 5: Create Booking
```
Backend → Start database transaction
Backend → Create booking record
Backend → Update slot status to "BOOKED"
Backend → Commit transaction
Backend → Return success: {id: 456, status: "CONFIRMED"}
Frontend → Show success message
Frontend → Redirect to dashboard
```

---

## 🎨 Key Features

### For Students
- ✅ Browse and search tutors
- ✅ View tutor profiles and ratings
- ✅ Book tutoring sessions
- ✅ View weekly booking calendar
- ✅ Cancel bookings (before session starts)
- ✅ Write reviews after sessions

### For Tutors
- ✅ Set weekly availability schedule
- ✅ View booking calendar
- ✅ Manage bookings (confirm/cancel)
- ✅ View received reviews
- ✅ Update profile and bio

### For Admins
- ✅ Manage users
- ✅ Manage courses
- ✅ Generate availability slots
- ✅ View system statistics

---

## 🔧 Development Tools

### Code Editor
- **VS Code** - Primary code editor

### Version Control
- **Git** - Track changes
- **GitHub** - Store code online, collaborate

### Testing
- **Django Test Framework** - Backend testing
- **React Dev Tools** - Frontend debugging

### Deployment (Future)
- **Nginx** - Web server
- **Gunicorn** - Python application server
- **PostgreSQL** - Production database

---

## 📚 Important Files

### Backend
- `requirements.txt` - Lists all Python packages
- `manage.py` - Django command-line tool
- `config/settings.py` - Main configuration file
- `config/urls.py` - Main URL routing

### Frontend
- `package.json` - Lists all Node.js packages
- `vite.config.js` - Vite configuration
- `src/App.jsx` - Main React component (2775 lines!)
- `src/main.jsx` - Entry point

---

## 💡 Simple Glossary

- **API** - Way for frontend and backend to talk to each other
- **JSON** - Format for sending data (looks like: `{"name": "Ali", "age": 20}`)
- **Token** - A special code that proves you're logged in
- **Endpoint** - A URL that does something (like `/api/accounts/login/`)
- **Serializer** - Converts Python objects to JSON and vice versa
- **Migration** - A way to update the database structure
- **Component** - A reusable piece of UI (like a button or card)
- **State** - Data that React keeps track of
- **Props** - Data passed from parent to child component
- **Hook** - Special React functions (like `useState`, `useEffect`)

---

## 🤝 Team Workflow

### Making Changes

1. **Pull latest code** - `git pull`
2. **Create a branch** - `git checkout -b feature-name`
3. **Make your changes** - Edit files
4. **Test locally** - Make sure it works
5. **Commit changes** - `git commit -m "Description"`
6. **Push to GitHub** - `git push`
7. **Create Pull Request** - Ask for review

### Running the Application

**Terminal 1 - Backend:**
```bash
python manage.py runserver
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Then open: `http://localhost:5173`

---

## ❓ Common Questions

### Q: Where is the data stored?
**A:** In PostgreSQL database on your local machine (port 5432)

### Q: How does the frontend know who's logged in?
**A:** It checks localStorage for a JWT token

### Q: What happens if I refresh the page?
**A:** React Router handles the URL, and the token is still in localStorage, so you stay logged in

### Q: How does the tutor rating get updated?
**A:** Every time a review is added or deleted, Django automatically recalculates the average

### Q: Can students cancel any booking?
**A:** No, only future bookings. Past bookings show as "COMPLETED" and can't be cancelled

### Q: Where are the diagrams we created?
**A:** In the `diagrams/plantuml-diagrams.puml` file

---

## 📞 Need Help?

- **Backend issues** - Check Django documentation: https://docs.djangoproject.com/
- **Frontend issues** - Check React documentation: https://react.dev/
- **Database issues** - Check PostgreSQL logs
- **Token issues** - Check browser localStorage (F12 → Application → Local Storage)

---

*Last updated: November 20, 2025*
