# Backend-Frontend Integration Guide
## AURAK Tutoring Center

This guide will help you connect your React frontend with your Django backend.

---

## 📋 What I've Done So Far

### ✅ Backend Changes

1. **Added Required Packages** (`requirements.txt`):
   - `djangorestframework-simplejwt==5.3.1` - JWT authentication
   - `django-cors-headers==4.3.1` - Allow frontend to communicate with backend

2. **Updated Django Settings** (`config/settings.py`):
   - Added `corsheaders` and `rest_framework_simplejwt` to `INSTALLED_APPS`
   - Added `CorsMiddleware` to `MIDDLEWARE`
   - Configured CORS to allow `http://localhost:5173` (Vite dev server)
   - Configured REST Framework to use JWT authentication
   - Set JWT token lifetime (5 hours for access, 1 day for refresh)

3. **Added Authentication Endpoints** (`accounts/`):
   - `/api/accounts/register/` - Register new users (POST)
   - `/api/accounts/login/` - Login and get JWT token (POST)
   - `/api/accounts/me/` - Get current user info (GET, requires auth)
   - `/api/accounts/token/refresh/` - Refresh JWT token (POST)
   
4. **Updated Serializers** (`accounts/serializers.py`):
   - Added `RegisterSerializer` for user registration
   - Enhanced `UserSerializer` to include `first_name`, `last_name`, `phone`
   - Added automatic profile creation (StudentProfile/TutorProfile) on registration

### ✅ Frontend Changes

1. **Created Environment File** (`frontend/.env`):
   - `VITE_API_BASE_URL=http://127.0.0.1:8000`

---

## 🚀 Step-by-Step Integration Instructions

### Step 1: Install Backend Dependencies

Open PowerShell in VS Code and navigate to the project root (NOT the frontend folder):

```powershell
cd "c:\Users\Win 10\OneDrive - American University of Ras Al Khaimah\Fall 2025\Software Engineering\aurak-tutoring-center"
```

**Activate your Python virtual environment:**
```powershell
.\venv\Scripts\Activate.ps1
```

**Install the new packages:**
```powershell
pip install -r requirements.txt
```

---

### Step 2: Update Frontend to Use Real API

In `frontend/src/App.jsx`, find this line (around line 42):

```javascript
const DEMO = true;
```

**Change it to:**
```javascript
const DEMO = false;
```

This will switch from hardcoded demo data to real API calls.

---

### Step 3: API Endpoint Mapping

Your frontend expects these endpoints (already configured):

| Frontend Expects | Django Provides | Status |
|-----------------|----------------|---------|
| `/api/accounts/login/` | ✅ JWT endpoint | Ready |
| `/api/accounts/register/` | ✅ Custom view | Ready |
| `/api/accounts/me/` | ✅ Custom view | Ready |
| `/api/catalog/courses/` | ✅ `CourseViewSet` | Ready |
| `/api/catalog/tutors/` | ⚠️ Needs tutor list view | **Need to create** |
| `/api/scheduling/slots/` | ✅ `AvailabilitySlotViewSet` | Ready |
| `/api/scheduling/bookings/` | ✅ `BookingViewSet` | Ready |
| `/api/reviews/reviews/` | ✅ `ReviewViewSet` | Ready |

---

### Step 4: What Still Needs Backend Work

#### 🔴 Critical: Tutors List Endpoint

The frontend expects `/api/catalog/tutors/` to return a list of tutors with this structure:

```json
[
  {
    "id": 101,
    "name": "Omar Nassar",
    "email": "omar@aurak.edu",
    "bio": "Calculus specialist",
    "avg_rating": 5.0,
    "rate": 80,
    "avatar_url": "https://..."
  }
]
```

**You need to create a view that:**
1. Queries `User` objects where `role='TUTOR'`
2. Joins with `TutorProfile` to get bio, rating, etc.
3. Returns in the format frontend expects

#### 🟡 Optional: Filter tutors by subject

Frontend calls `/api/catalog/tutors/?subject=5` - you should filter tutors who teach that course using the `Teaches` model.

---

### Step 5: Frontend API Adjustments Needed

In `frontend/src/App.jsx`, the `realApi` object (starting around line 188) needs these updates:

1. **Login endpoint:**
   ```javascript
   async login({ email, password }) {
     return request("/api/accounts/login/", { 
       method: "POST", 
       body: { email, password }  // Changed from username
     }).then((d) => { 
       storage.token = d.access;  // JWT returns 'access' token
       notifyAuthChange(); 
       return d; 
     });
   }
   ```

2. **Subjects endpoint:** Change `subjects` to `courses`
   ```javascript
   async subjects(params = {}) {
     const q = new URLSearchParams(params).toString();
     return request(`/api/catalog/courses/${q ? `?${q}` : ""}`);
   }
   ```

3. **Tutors endpoint:** Map data from your backend structure
   ```javascript
   async tutors(params = {}) {
     const q = new URLSearchParams(params).toString();
     const data = await request(`/api/accounts/tutors/${q ? `?${q}` : ""}`);
     // Map backend data to frontend format
     return data.map(t => ({
       id: t.user.id,
       name: `${t.user.first_name} ${t.user.last_name}`,
       email: t.user.email,
       bio: t.bio,
       avg_rating: parseFloat(t.rating_avg) || 0,
       rate: 0,  // You may need to add this to TutorProfile model
       avatar_url: t.photo
     }));
   }
   ```

---

### Step 6: Run Both Servers

#### Terminal 1: Django Backend

```powershell
# Navigate to project root
cd "c:\Users\Win 10\OneDrive - American University of Ras Al Khaimah\Fall 2025\Software Engineering\aurak-tutoring-center"

# Activate virtual environment
.\venv\Scripts\Activate.ps1

# Add Node.js to PATH (if not persistent)
$env:Path += ";C:\Program Files\nodejs"

# Run Django
python manage.py runserver
```

Backend will run on **http://127.0.0.1:8000**

#### Terminal 2: React Frontend

```powershell
# Navigate to frontend
cd "c:\Users\Win 10\OneDrive - American University of Ras Al Khaimah\Fall 2025\Software Engineering\aurak-tutoring-center\frontend"

# Add Node.js to PATH (if needed)
$env:Path += ";C:\Program Files\nodejs"

# Run Vite
npm run dev
```

Frontend will run on **http://localhost:5173**

---

## 🧪 Testing the Integration

### 1. Test Registration
- Go to http://localhost:5173/register
- Fill in the form
- Check Django admin to see if user was created

### 2. Test Login
- Use the credentials you just registered
- Check browser DevTools > Application > LocalStorage for JWT token

### 3. Test API Calls
- Open browser DevTools > Network tab
- Navigate around the site
- You should see API calls to `http://127.0.0.1:8000/api/...`

---

## 🔧 Common Issues & Solutions

### Issue: CORS errors in browser console

**Solution:** Make sure:
- `corsheaders` is installed
- `CorsMiddleware` is in `MIDDLEWARE` (before `CommonMiddleware`)
- `CORS_ALLOWED_ORIGINS` includes `http://localhost:5173`

### Issue: 401 Unauthorized errors

**Solution:**
- Check if JWT token is in LocalStorage
- Verify token is being sent in `Authorization: Bearer <token>` header
- Token may have expired (5-hour lifetime)

### Issue: Frontend shows "No tutors found"

**Solution:** You need to create the tutors list endpoint (see Step 4 above)

### Issue: Node.js commands not found after restart

**Solution:** Re-run this in your terminal:
```powershell
$env:Path += ";C:\Program Files\nodejs"
```

Or add Node.js to Windows PATH permanently:
1. Search "Environment Variables" in Windows
2. Edit System Variables > Path
3. Add `C:\Program Files\nodejs`
4. Restart VS Code

---

## 📝 Next Steps

1. **Install backend packages** (`pip install -r requirements.txt`)
2. **Create tutors list view** in `catalog/views.py`
3. **Update frontend** `DEMO = false` in App.jsx
4. **Test registration/login** flow
5. **Add real data** to your database via Django admin
6. **Test all features** (catalog, booking, reviews)

---

## 🎯 Final Checklist

Backend:
- [ ] Install `django-cors-headers` and `djangorestframework-simplejwt`
- [ ] Run migrations if needed (`python manage.py migrate`)
- [ ] Create superuser if needed (`python manage.py createsuperuser`)
- [ ] Add sample data via admin panel
- [ ] Create tutors list endpoint
- [ ] Start Django server

Frontend:
- [ ] Set `DEMO = false` in App.jsx
- [ ] Update API endpoint mappings
- [ ] Start Vite dev server
- [ ] Test all pages

---

## 💡 Tips

- Use Django admin (http://127.0.0.1:8000/admin) to manage data
- Use browser DevTools Network tab to debug API calls
- Check Django terminal for API request logs
- JWT tokens expire—you'll need to login again after 5 hours

---

## 📞 Need Help?

If you encounter issues:
1. Check both terminal outputs for error messages
2. Check browser console for frontend errors
3. Verify .env file exists in frontend folder
4. Ensure both servers are running simultaneously

---

**Good luck with your integration! 🚀**
