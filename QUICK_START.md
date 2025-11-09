# AURAK Tutoring Center - Quick Start Guide

## Prerequisites

- ✅ Python 3.8+ installed
- ✅ Node.js 18+ installed
- ✅ PostgreSQL database running
- ✅ Virtual environment created (`venv`)

---

## First Time Setup

### 1. Install Backend Dependencies

```powershell
# Navigate to project root
cd "c:\Users\Win 10\OneDrive - American University of Ras Al Khaimah\Fall 2025\Software Engineering\aurak-tutoring-center"

# Activate virtual environment
.\venv\Scripts\Activate.ps1

# Install Python packages
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser
```

### 2. Install Frontend Dependencies

```powershell
# Navigate to frontend
cd frontend

# Install npm packages
npm install
```

---

## Running the Application

### Option 1: Two Separate Terminals (Recommended)

#### Terminal 1 - Backend (Django)
```powershell
cd "c:\Users\Win 10\OneDrive - American University of Ras Al Khaimah\Fall 2025\Software Engineering\aurak-tutoring-center"
.\venv\Scripts\Activate.ps1
$env:Path += ";C:\Program Files\nodejs"
python manage.py runserver
```

#### Terminal 2 - Frontend (React/Vite)
```powershell
cd "c:\Users\Win 10\OneDrive - American University of Ras Al Khaimah\Fall 2025\Software Engineering\aurak-tutoring-center\frontend"
$env:Path += ";C:\Program Files\nodejs"
npm run dev
```

---

### Option 2: VS Code Tasks (Coming Soon)

We can create VS Code tasks to launch both servers with one click.

---

## Accessing the Application

- **Frontend:** http://localhost:5173
- **Backend API:** http://127.0.0.1:8000/api/
- **Django Admin:** http://127.0.0.1:8000/admin/

---

## Testing the Integration

1. **Start both servers** (see above)
2. **Open frontend:** http://localhost:5173
3. **Register a new user:**
   - Go to `/register`
   - Fill in the form
   - Choose "Student" or "Tutor"
4. **Login with your credentials**
5. **Browse the catalog** and test features

---

## Common Commands

### Backend Commands

```powershell
# Activate virtual environment
.\venv\Scripts\Activate.ps1

# Run migrations
python manage.py migrate

# Create migrations after model changes
python manage.py makemigrations

# Create superuser
python manage.py createsuperuser

# Run development server
python manage.py runserver

# Shell (interactive Python)
python manage.py shell

# Load sample data (if fixtures exist)
python manage.py loaddata fixtures/sample_data.json
```

### Frontend Commands

```powershell
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

---

## Troubleshooting

### Backend Issues

**Problem:** `ModuleNotFoundError: No module named 'corsheaders'`
**Solution:**
```powershell
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**Problem:** Database connection errors
**Solution:** Check your `.env` file has correct database credentials

**Problem:** `django.db.migrations.exceptions.InconsistentMigrationHistory`
**Solution:**
```powershell
python manage.py migrate --fake
```

### Frontend Issues

**Problem:** `node: command not found` or `npm: command not found`
**Solution:**
```powershell
$env:Path += ";C:\Program Files\nodejs"
```

**Problem:** CORS errors in browser console
**Solution:**
- Ensure backend is running
- Check `config/settings.py` has correct CORS configuration
- Restart Django server

**Problem:** 401 Unauthorized errors
**Solution:**
- Check if you're logged in
- JWT token may have expired—login again
- Clear browser localStorage and login again

---

## Quick Checks

### Is Backend Running?
```powershell
# Test in PowerShell or browser
curl http://127.0.0.1:8000/api/catalog/courses/
```

### Is Frontend Running?
Open http://localhost:5173 in your browser

### Is Database Connected?
```powershell
python manage.py dbshell
```

---

## Environment Variables

### Backend (`.env` in project root)
```env
SECRET_KEY=your-secret-key
DEBUG=True
DB_NAME=aurak_tutoring
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
TIME_ZONE=Asia/Dubai
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

---

## Adding Sample Data

### Via Django Admin
1. Start backend: `python manage.py runserver`
2. Go to http://127.0.0.1:8000/admin/
3. Login with superuser credentials
4. Add Courses, Users (Tutors), Languages, etc.

### Via Django Shell
```powershell
python manage.py shell
```

```python
from accounts.models import User, TutorProfile
from catalog.models import Course

# Create a tutor
tutor = User.objects.create_user(
    username='omar',
    email='omar@aurak.edu',
    password='Test123!',
    first_name='Omar',
    last_name='Nassar',
    role='TUTOR'
)
TutorProfile.objects.create(
    user=tutor,
    bio='Calculus specialist',
    experience_years=3
)

# Create a course
Course.objects.create(
    code='MATH101',
    name='Calculus I',
    department='Mathematics'
)
```

---

## Next Steps

1. ✅ Complete backend-frontend integration
2. ⬜ Add real tutor data via admin
3. ⬜ Test booking flow
4. ⬜ Test review system
5. ⬜ Configure email notifications
6. ⬜ Deploy to production

---

## Need Help?

- Check `INTEGRATION_GUIDE.md` for detailed setup
- Check `API_ENDPOINTS.md` for API documentation
- Check browser DevTools console for frontend errors
- Check terminal output for backend errors

---

**Happy Coding! 🚀**
