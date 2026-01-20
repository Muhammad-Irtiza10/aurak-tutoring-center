# Session Reminder System

## Overview
Automated email reminders are sent to students and tutors 1 hour before their confirmed tutoring sessions.

## Features
- ✅ Sends reminders to students 1 hour before session
- ✅ Sends reminders to tutors 1 hour before session
- ✅ Includes all additional students in group sessions
- ✅ Prevents duplicate reminders with `reminder_sent` flag
- ✅ Only sends for CONFIRMED bookings

## Manual Testing

To test the reminder system manually, run:

```bash
python manage.py send_session_reminders
```

This will:
1. Find all CONFIRMED bookings starting in 55-65 minutes
2. Send reminder emails to students and tutors
3. Mark bookings as reminded to prevent duplicates
4. Display success/error messages in console

## Automated Scheduling (Production)

### Option 1: Cron Job (Linux/Mac)

Add to crontab (`crontab -e`):

```bash
# Run every 10 minutes
*/10 * * * * cd /path/to/aurak-tutoring-center && /path/to/.venv/bin/python manage.py send_session_reminders >> /var/log/session_reminders.log 2>&1
```

### Option 2: Windows Task Scheduler

1. Open Task Scheduler
2. Create Basic Task → Name: "Session Reminders"
3. Trigger: Daily, repeat every 10 minutes
4. Action: Start a program
   - Program: `C:\path\to\.venv\Scripts\python.exe`
   - Arguments: `manage.py send_session_reminders`
   - Start in: `C:\path\to\aurak-tutoring-center`

### Option 3: Render Cron Jobs (For Render Deployment)

Add to `render.yaml`:

```yaml
services:
  - type: cron
    name: session-reminders
    env: python
    schedule: "*/10 * * * *"  # Every 10 minutes
    buildCommand: "pip install -r requirements.txt"
    startCommand: "python manage.py send_session_reminders"
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: aurak-tutoring-db
          property: connectionString
      - key: SECRET_KEY
        sync: false
      # ... other env vars
```

### Option 4: Celery (Advanced)

For more robust scheduling, consider using Celery with Redis:

1. Install: `pip install celery redis`
2. Configure periodic tasks in Django settings
3. Run celery beat scheduler

## Email Content

### Student Reminder:
```
Subject: Reminder: Tutoring Session in 1 Hour - [Course Name]

Hello [Student Name],

This is a reminder that you have a tutoring session starting in 1 hour.

Session Details:
• Tutor: [Tutor Name]
• Course: [Course Name]
• Date & Time: [DateTime]
• Duration: [X] minutes

Please be on time and prepared for your session.
```

### Tutor Reminder:
```
Subject: Reminder: Tutoring Session in 1 Hour - [Course Name]

Hello [Tutor Name],

This is a reminder that you have a tutoring session starting in 1 hour.

Session Details:
• Student(s): [Student Names]
• Course: [Course Name]
• Date & Time: [DateTime]
• Duration: [X] minutes

Please be prepared and on time for your session.
```

## Monitoring

Check logs to ensure reminders are being sent:

```bash
# View recent reminder activity
python manage.py send_session_reminders --verbosity 2

# Check database for reminder status
python manage.py shell
>>> from scheduling.models import Booking
>>> Booking.objects.filter(reminder_sent=True).count()
```

## Troubleshooting

**Reminders not sending?**
1. Check email configuration in `config/settings.py`
2. Verify `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD`
3. Test email manually: `python manage.py shell` → `send_mail(...)`

**Duplicate reminders?**
- The `reminder_sent` flag prevents this
- Only bookings with `reminder_sent=False` get processed

**Wrong timing?**
- Command checks for sessions starting in 55-65 minutes
- Run the command every 10 minutes for best coverage
- Adjust the time window in `send_session_reminders.py` if needed

## Database Field

The `Booking` model includes:
- `reminder_sent` (BooleanField): Tracks whether reminder was sent
- Default: `False`
- Set to `True` after successful email delivery
