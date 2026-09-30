# Manager Approval Workflow - Testing Guide

## Overview
This guide explains how to test the new manager approval workflow for tutor profile changes.

## What Was Implemented

### Backend Changes
1. **New Role**: Added `MANAGER` role to User model
2. **ChangeRequest Model**: Stores pending changes with fields:
   - `tutor`: Foreign key to the tutor requesting change
   - `change_type`: PROFILE, TUTOR_INFO, COURSES, or AVAILABILITY
   - `old_data`: JSON snapshot of current data
   - `new_data`: JSON snapshot of requested changes
   - `status`: PENDING, APPROVED, or REJECTED
   - `reviewed_by`: Foreign key to manager who reviewed
   - `rejection_reason`: Optional text if rejected

3. **Modified Endpoints** (tutors create requests instead of direct updates):
   - `PUT /api/accounts/update-profile/` - Basic profile info
   - `PUT /api/accounts/update-tutor-info/` - Bio and years of experience
   - `PUT /api/accounts/update-courses/` - Teaching courses
   - `PUT /api/accounts/weekly-availability/` - Weekly schedule

4. **New Manager Endpoints**:
   - `GET /api/accounts/manager/pending-requests/` - List all pending requests
   - `POST /api/accounts/manager/approve/<id>/` - Approve and apply changes
   - `POST /api/accounts/manager/reject/<id>/` - Reject with optional reason

### Frontend Changes
1. **Updated Save Handlers**: All tutor edit handlers now check for `data.pending` and show "Change request submitted! Waiting for manager approval."
2. **Manager Login Page**: `/manager/login` - Simple email/password form
3. **Manager Dashboard**: `/manager/dashboard` - Table showing pending requests with approve/reject buttons

## Test Credentials

### Admin Account
- Email: `admin@aurak.ac.ae`
- Password: the DJANGO_SUPERUSER_PASSWORD you set
- Role: ADMIN

### Manager Account
- Email: `manager@aurak.ac.ae`
- Password: the MANAGER_PASSWORD you set
- Role: MANAGER
- Login URL: http://localhost:5173/manager/login

### Sample Tutor Account (if exists)
- Check your database for existing tutors
- Or create one via Django admin

## Testing Steps

### Step 1: Start Backend Server
```bash
cd "c:\Users\Win 10\OneDrive - American University of Ras Al Khaimah\Fall 2025\Software Engineering\aurak-tutoring-center"
.\.venv\Scripts\python.exe manage.py runserver
```

### Step 2: Start Frontend Server
```bash
cd frontend
npm run dev
```

### Step 3: Test Tutor Change Request
1. Login as a **tutor** at http://localhost:5173
2. Go to Account page
3. Click "Edit Profile" or "Edit Tutor Info"
4. Make changes (e.g., change bio, update courses)
5. Click Save
6. **Expected Result**: Alert shows "Change request submitted! Waiting for manager approval."
7. Changes should NOT be visible yet

### Step 4: Test Manager Login
1. Navigate to http://localhost:5173/manager/login
2. Login with manager credentials:
   - Email: `manager@aurak.ac.ae`
   - Password: the MANAGER_PASSWORD you set
3. **Expected Result**: Redirected to `/manager/dashboard`

### Step 5: Test Manager Dashboard
1. After login, you should see the manager dashboard
2. **Expected Result**: 
   - Pending requests count shown at top
   - Table with columns: Type, Tutor, Current, Requested, Date, Actions
   - Each row has green "Approve" and red "Reject" buttons

### Step 6: Test Approval
1. Click "Approve" on a pending request
2. Confirm the action
3. **Expected Result**:
   - Alert: "Request approved successfully!"
   - Request removed from pending list
   - Changes now applied to tutor's profile

### Step 7: Verify Changes Applied
1. Logout from manager dashboard
2. Login again as the **tutor**
3. Go to Account page
4. **Expected Result**: Changes are now visible in the profile

### Step 8: Test Rejection
1. Login as tutor again
2. Make another change (e.g., edit availability)
3. Save (creates another request)
4. Login as manager at `/manager/login`
5. Click "Reject" on the new request
6. Enter rejection reason: "Please coordinate with team first"
7. **Expected Result**:
   - Alert: "Request rejected."
   - Request removed from pending list
   - Changes NOT applied to tutor's profile

### Step 9: Test All Change Types
Test each of the four change types:

**PROFILE Changes**:
- Edit first name, last name, email, phone
- Save → creates PROFILE request

**TUTOR_INFO Changes**:
- Edit bio or years_of_experience
- Save → creates TUTOR_INFO request

**COURSES Changes**:
- Add or remove teaching courses
- Save → creates COURSES request

**AVAILABILITY Changes**:
- Modify weekly schedule (add/remove time blocks)
- Save → creates AVAILABILITY request

## Database Verification

### Check Pending Requests
```sql
SELECT * FROM accounts_changerequest WHERE status = 'PENDING';
```

### Check Approved Requests
```sql
SELECT * FROM accounts_changerequest WHERE status = 'APPROVED';
```

### View Request Details
```sql
SELECT 
    cr.id,
    cr.change_type,
    cr.status,
    u.email as tutor_email,
    m.email as manager_email,
    cr.created_at,
    cr.reviewed_at
FROM accounts_changerequest cr
JOIN accounts_user u ON cr.tutor_id = u.id
LEFT JOIN accounts_user m ON cr.reviewed_by_id = m.id
ORDER BY cr.created_at DESC;
```

## API Testing with curl

### Get Pending Requests (as manager)
```bash
curl -H "Authorization: Bearer YOUR_MANAGER_TOKEN" \
     http://localhost:8000/api/accounts/manager/pending-requests/
```

### Approve Request
```bash
curl -X POST \
     -H "Authorization: Bearer YOUR_MANAGER_TOKEN" \
     http://localhost:8000/api/accounts/manager/approve/1/
```

### Reject Request
```bash
curl -X POST \
     -H "Authorization: Bearer YOUR_MANAGER_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"reason": "Not approved"}' \
     http://localhost:8000/api/accounts/manager/reject/1/
```

## Troubleshooting

### Issue: Manager login shows "Access denied"
**Solution**: Make sure the user has role='MANAGER' in the database.

### Issue: Tutor changes save immediately instead of creating request
**Solution**: Check that the user has role='TUTOR' (not ADMIN or STUDENT).

### Issue: Manager dashboard shows empty list
**Solution**: 
1. First create a change request by logging in as a tutor and editing profile
2. Check database: `SELECT * FROM accounts_changerequest WHERE status='PENDING'`

### Issue: Approval doesn't apply changes
**Solution**: Check Django server logs for errors in the `approve_change_request` function.

### Issue: "Token is invalid or expired"
**Solution**: Login again to get a fresh token.

## Production Deployment

### Environment Variables
No new environment variables needed. The MANAGER role is a standard database value.

### Database Migration
Migration `0002_alter_user_role_changerequest.py` must be applied:
```bash
python manage.py migrate
```

### Create Manager User on Production
```bash
python manage.py create_manager_user
```

Or create manually via Django shell:
```python
from accounts.models import User
User.objects.create_user(
    username='manager',
    email='manager@aurak.ac.ae',
    password='<choose-a-strong-password>',
    first_name='Manager',
    last_name='User',
    role='MANAGER'
)
```

### Render Deployment
1. Push code to GitHub
2. Render auto-deploys
3. Run migration via Render dashboard: `python manage.py migrate`
4. Create manager user: `python manage.py create_manager_user`
5. Manager login URL: https://your-app.onrender.com/manager/login

## Security Notes

1. **Manager-only endpoints**: All manager endpoints check that `request.user.role == 'MANAGER'`
2. **Token authentication**: Uses JWT tokens from login
3. **CORS**: Ensure frontend origin is in CORS_ALLOWED_ORIGINS
4. **Password**: Change default password after first login

## Features Summary

✅ Tutors can request changes to profile, bio, courses, availability
✅ Changes don't apply immediately - create pending requests
✅ Manager sees all pending requests in simple dashboard
✅ Manager can approve (applies changes) or reject (no changes)
✅ Separate manager login page (not Django admin)
✅ Frontend shows appropriate messages for pending/approved states
✅ All changes tracked with old/new data and timestamps
