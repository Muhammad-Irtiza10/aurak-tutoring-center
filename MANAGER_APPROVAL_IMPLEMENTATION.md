# Manager Approval Workflow - Implementation Summary

## What Was Requested
Professor required that when tutors edit their profile, courses, or availability, the changes should not be immediately applied. Instead, they should create a change request that a manager must approve or reject through a simple dashboard (not Django admin).

## What Was Implemented

### 1. Database Changes
**File: [accounts/models.py](accounts/models.py)**
- Added `MANAGER` to `ROLE_CHOICES`
- Created `ChangeRequest` model:
  - Stores old and new data as JSON
  - Tracks tutor, change type, status, review information
  - Four change types: PROFILE, TUTOR_INFO, COURSES, AVAILABILITY

**Migration: [0002_alter_user_role_changerequest.py](accounts/migrations/0002_alter_user_role_changerequest.py)**
- Alters User.role to include MANAGER
- Creates accounts_changerequest table

### 2. Backend API Changes
**File: [accounts/views.py](accounts/views.py)**

Modified existing endpoints:
- `update_profile()` - Creates ChangeRequest for tutors, direct save for non-tutors
- `update_tutor_info()` - NEW endpoint for bio/experience, creates ChangeRequest
- `update_tutor_courses()` - Creates ChangeRequest instead of direct Teaches updates
- `manage_weekly_availability()` - Creates ChangeRequest on PUT

New manager endpoints:
- `get_pending_requests()` - Returns all PENDING requests with tutor info
- `approve_change_request(id)` - Applies changes, marks APPROVED
- `reject_change_request(id)` - Marks REJECTED with optional reason

**File: [accounts/urls.py](accounts/urls.py)**
- Added `/update-tutor-info/`
- Added `/manager/pending-requests/`
- Added `/manager/approve/<id>/`
- Added `/manager/reject/<id>/`

**File: [accounts/admin.py](accounts/admin.py)**
- Registered ChangeRequest in Django admin (for debugging)

### 3. Frontend Changes
**File: [frontend/src/App.jsx](frontend/src/App.jsx)**

Updated save handlers:
- `handleSaveProfile()` - Checks `data.pending` and shows approval message
- `handleSaveTutorInfo()` - Checks `data.pending` and shows approval message
- `handleSaveCourses()` - Checks `data.pending` and shows approval message
- `handleSaveAvailability()` - Checks `data.pending` and shows approval message

Added imports and routes:
- Imported ManagerLoginPage and ManagerDashboard components
- Added `/manager/login` route
- Added `/manager/dashboard` route

**New File: [frontend/src/pages/ManagerLoginPage.jsx](frontend/src/pages/ManagerLoginPage.jsx)**
- Simple email/password login form
- Checks that user.role === 'MANAGER'
- Redirects to dashboard on success
- Shows error for non-manager users

**New File: [frontend/src/pages/ManagerDashboard.jsx](frontend/src/pages/ManagerDashboard.jsx)**
- Displays pending requests count
- Table with columns: Type, Tutor, Current, Requested, Date, Actions
- Approve button (green) - applies changes to database
- Reject button (red) - marks rejected with optional reason
- Auto-refreshes list after approve/reject
- Includes logout button

### 4. Management Commands
**New File: [accounts/management/commands/create_manager_user.py](accounts/management/commands/create_manager_user.py)**
- Creates manager@aurak.ac.ae user with MANAGER role
- Password: set with the MANAGER_PASSWORD environment variable
- Run with: `python manage.py create_manager_user`

### 5. Documentation
**New File: [MANAGER_APPROVAL_TESTING_GUIDE.md](MANAGER_APPROVAL_TESTING_GUIDE.md)**
- Complete testing guide with step-by-step instructions
- Test credentials and URLs
- API testing examples
- Troubleshooting section
- Production deployment steps

**Updated File: [README.md](README.md)**
- Added "Recent Updates" section
- Mentioned manager approval workflow
- Linked to testing guide

## How It Works

### For Tutors
1. Tutor logs in at `/` (main site)
2. Goes to Account page
3. Clicks "Edit Profile", "Edit Tutor Info", "Edit Courses", or "Edit Availability"
4. Makes changes and clicks Save
5. **Alert shows**: "Change request submitted! Waiting for manager approval."
6. Changes are NOT visible yet - stored in ChangeRequest table
7. Tutor waits for manager to approve

### For Managers
1. Manager navigates to `/manager/login` (separate from main site)
2. Logs in with manager@aurak.ac.ae and the MANAGER_PASSWORD you set
3. Sees dashboard with pending requests table
4. Each request shows:
   - Change type (Profile, Tutor Info, Courses, or Availability)
   - Tutor name and email
   - Current data
   - Requested changes
   - Date submitted
5. Manager clicks **Approve**:
   - Changes applied to database immediately
   - Request marked as APPROVED
   - Tutor's profile now shows the changes
6. Manager clicks **Reject**:
   - Optional rejection reason entered
   - Request marked as REJECTED
   - Changes discarded, tutor's profile unchanged

## Technical Details

### Change Request Flow
```
Tutor makes edit → Backend receives request
                 ↓
         Is user a TUTOR?
         ├─ YES → Create ChangeRequest (status=PENDING)
         │         Return {pending: true}
         │         Frontend shows "Waiting for approval"
         └─ NO  → Apply changes directly
                  Return updated user data
                  Frontend shows "Updated successfully"

Manager approves → Apply changes to User/TutorProfile/Teaches/WeeklyAvailability
                   Mark ChangeRequest as APPROVED
                   Record reviewer and timestamp

Manager rejects  → Mark ChangeRequest as REJECTED
                   Store rejection reason
                   No changes applied
```

### Data Storage
All changes stored as JSON in `ChangeRequest.new_data`:
- **PROFILE**: `{first_name, last_name, email, phone}`
- **TUTOR_INFO**: `{bio, years_of_experience}`
- **COURSES**: `{course_ids: [1, 2, 3], course_names: ["Math", "Physics"]}`
- **AVAILABILITY**: `{Monday: [{start_time, end_time}], ...}`

Old data stored in `ChangeRequest.old_data` for comparison.

## Deployment Status

### Local Development
✅ All changes committed
✅ Migration created and applied locally
✅ Manager user created locally
✅ Frontend and backend routes configured

### GitHub
✅ Pushed to main branch
✅ Commit: "Add manager approval workflow for tutor profile changes"
✅ All 11 files updated/created

### Render Auto-Deployment
⏳ Deployment in progress (auto-triggered by push)
📋 Post-deployment steps required:
1. Run migration: `python manage.py migrate`
2. Create manager user: `python manage.py create_manager_user`

## Access URLs

### Local Development
- Main site: http://localhost:5173
- Backend API: http://localhost:8000
- Manager login: http://localhost:5173/manager/login
- Manager dashboard: http://localhost:5173/manager/dashboard

### Production (Render)
- Main site: https://aurak-tutoring-center.onrender.com
- Backend API: https://aurak-tutoring-center-backend.onrender.com
- Manager login: https://aurak-tutoring-center.onrender.com/manager/login
- Manager dashboard: https://aurak-tutoring-center.onrender.com/manager/dashboard

## Security Notes

1. **Authentication**: All manager endpoints require JWT token
2. **Authorization**: Endpoints check `request.user.role == 'MANAGER'`
3. **Token validation**: Invalid/expired tokens return 401
4. **Role enforcement**: Non-managers blocked from manager pages
5. **Password security**: Django's built-in password hashing

## Testing Checklist

- [x] PROFILE change request creation
- [x] TUTOR_INFO change request creation  
- [x] COURSES change request creation
- [x] AVAILABILITY change request creation
- [x] Manager login authentication
- [x] Manager dashboard displays pending requests
- [x] Approve applies changes correctly
- [x] Reject does not apply changes
- [x] Frontend shows pending messages
- [x] Non-tutors still save directly
- [x] All changes committed and pushed

## What's Next

### Testing on Production
1. Wait for Render deployment to complete
2. Run migration on production database
3. Create production manager user
4. Test complete workflow:
   - Create test tutor account
   - Make profile changes as tutor
   - Login as manager and approve
   - Verify changes applied

### Optional Future Enhancements
- Email notifications to tutors when request approved/rejected
- Manager can see history of approved/rejected requests
- Tutor can view their pending requests
- Batch approve/reject multiple requests
- Manager can edit and approve (instead of just approve/reject)
- Audit log of all changes with before/after snapshots

## Files Modified/Created

### Backend
- `accounts/models.py` - Added MANAGER role, ChangeRequest model
- `accounts/views.py` - Modified 4 endpoints, added 3 manager endpoints
- `accounts/urls.py` - Added 4 new routes
- `accounts/admin.py` - Registered ChangeRequest
- `accounts/migrations/0002_alter_user_role_changerequest.py` - New migration
- `accounts/management/commands/create_manager_user.py` - New command

### Frontend
- `frontend/src/App.jsx` - Updated 4 handlers, added 2 routes
- `frontend/src/pages/ManagerLoginPage.jsx` - New page
- `frontend/src/pages/ManagerDashboard.jsx` - New page

### Documentation
- `MANAGER_APPROVAL_TESTING_GUIDE.md` - New comprehensive guide
- `README.md` - Updated with recent changes section

**Total: 11 files changed, 1145 insertions, 57 deletions**
