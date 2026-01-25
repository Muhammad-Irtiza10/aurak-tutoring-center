# Hours Tracking Feature

## Overview
Track study hours for students and teaching hours for tutors based on **COMPLETED sessions only**. Hours are displayed in individual analytics and PDF reports.

## Important: Hour Format
Hours are displayed in **decimal format**:
- `1.0h` = 1 hour (60 minutes)
- `0.5h` = 30 minutes (half hour)
- `0.25h` = 15 minutes (quarter hour)
- `8.75h` = 8 hours 45 minutes (8 + 0.75×60 = 8 + 45 minutes)

**Converting decimal to time**:
- Take the decimal part and multiply by 60 to get minutes
- Example: 2.5 hours = 2 hours + (0.5 × 60) = 2 hours 30 minutes
- Example: 8.75 hours = 8 hours + (0.75 × 60) = 8 hours 45 minutes

## Implementation Details

### Student Study Hours
**Calculation Method**: Sum of actual COMPLETED booking durations

**Logic**:
- For each **COMPLETED** booking the student has:
  - Calculate duration: `end_at - start_at`
  - Add to total study time
- Examples:
  - 30-minute completed session = 0.5 hours
  - 1-hour completed session = 1.0 hours
  - 45-minute completed session = 0.75 hours

**Use Case**: Accurately tracks how much time student spent in completed tutoring sessions

### Tutor Teaching Hours
**Calculation Method**: Sum of full slot durations where tutor had at least one COMPLETED booking

**Logic**:
- For each availability slot that has ANY **COMPLETED** booking:
  - Count the FULL slot duration (typically 1 hour)
  - Even if only 15 minutes was completed, count the full hour
- For slots with NO completed bookings:
  - Don't count (either no booking or booking wasn't completed)

**Rationale**: 
- If ANY student completes a booking in a tutor's slot, the tutor was at the center for the entire session
- If no completed bookings, tutor wasn't required to be at center

**Examples**:
- Slot 9:00-10:00 with 15-min COMPLETED booking → Count 1.0 hour
- Slot 10:00-11:00 with 1-hour COMPLETED booking → Count 1.0 hour  
- Slot 11:00-12:00 with CONFIRMED booking (not completed) → Count 0 hours
- Slot 14:00-15:00 with 2 COMPLETED bookings (30 min each) → Count 1.0 hour

## Backend Implementation

### Student Analytics Endpoint
**File**: `accounts/views.py` - `student_analytics()`

**Added Code**:
```python
# Calculate total study hours (sum of COMPLETED booking durations only)
total_study_minutes = 0
completed_bookings = Booking.objects.filter(student=student, status='COMPLETED')
for booking in completed_bookings:
    duration = (booking.end_at - booking.start_at).total_seconds() / 60
    total_study_minutes += duration
total_study_hours = round(total_study_minutes / 60, 2)
```

**Response Update**:
```json
{
  "stats": {
    ...
    "total_study_hours": 12.5
  }
}
```

### Tutor Analytics Endpoint
**File**: `accounts/views.py` - `tutor_analytics()`

**Added Code**:
```python
# Calculate total teaching hours (sum of slot durations where tutor had at least one COMPLETED booking)
from scheduling.models import AvailabilitySlot

# Get all slots that have at least one COMPLETED booking
booked_slots = AvailabilitySlot.objects.filter(
    tutor=tutor,
    bookings__status='COMPLETED'
).distinct()

total_teaching_minutes = 0
for slot in booked_slots:
    duration = (slot.end_at - slot.start_at).total_seconds() / 60
    total_teaching_minutes += duration
total_teaching_hours = round(total_teaching_minutes / 60, 2)
```

**Response Update**:
```json
{
  "stats": {
    ...
    "total_teaching_hours": 24.0
  }
}
```

## Frontend Implementation

### Student Analytics Display
**File**: `frontend/src/pages/ManagerDashboard.jsx`

**UI Card Added**:
```jsx
<div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900 dark:to-indigo-800 rounded-lg p-4">
  <p className="text-sm text-indigo-700 dark:text-indigo-300 font-medium">Study Hours</p>
  <p className="text-2xl font-bold text-indigo-900 dark:text-indigo-100 mt-1">
    {studentAnalytics.stats.total_study_hours || 0}h
  </p>
</div>
```

**PDF Report Added**:
```javascript
doc.text('Total Study Hours:', 14, yPos);
doc.text(`${studentAnalytics.stats.total_study_hours || 0} hours`, 70, yPos);
```

### Tutor Analytics Display
**File**: `frontend/src/pages/ManagerDashboard.jsx`

**UI Card Added**:
```jsx
<div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900 dark:to-indigo-800 rounded-lg p-4">
  <p className="text-sm text-indigo-700 dark:text-indigo-300 font-medium">Teaching Hours</p>
  <p className="text-2xl font-bold text-indigo-900 dark:text-indigo-100 mt-1">
    {tutorAnalytics.stats.total_teaching_hours || 0}h
  </p>
</div>
```

**PDF Report Added**:
```javascript
doc.text('Total Teaching Hours:', 14, yPos);
doc.text(`${tutorAnalytics.stats.total_teaching_hours || 0} hours`, 70, yPos);
```

## User Experience

### Manager Dashboard

**Viewing Student Hours**:
1. Navigate to Manager Dashboard
2. Click on a student in the analytics section
3. See "Study Hours" card in the stats grid
4. Download PDF report to see study hours in printed format

**Viewing Tutor Hours**:
1. Navigate to Manager Dashboard
2. Click on a tutor in the analytics section
3. See "Teaching Hours" card in the stats grid
4. Download PDF report to see teaching hours in printed format

## Database Queries

### Student Hours Query
```python
# Get all COMPLETED bookings for student
completed_bookings = Booking.objects.filter(student=student, status='COMPLETED')

# Calculate duration for each
for booking in completed_bookings:
    duration = (booking.end_at - booking.start_at).total_seconds() / 60
```

### Tutor Hours Query
```python
# Get all slots with at least one COMPLETED booking
booked_slots = AvailabilitySlot.objects.filter(
    tutor=tutor,
    bookings__status='COMPLETED'  # Only COMPLETED bookings
).distinct()

# Calculate full slot duration for each
for slot in booked_slots:
    duration = (slot.end_at - slot.start_at).total_seconds() / 60
```

## Business Rules

### Student Study Hours
✅ Count ONLY COMPLETED bookings (status='COMPLETED')
✅ Count actual booking duration
✅ Sum across all time (not just current month)
✅ Precision: 2 decimal places
✅ Format: Decimal hours (e.g., 8.75h = 8 hours 45 minutes)

### Tutor Teaching Hours
✅ Count ONLY slots with COMPLETED bookings
✅ Count FULL slot duration if ANY completed booking exists
✅ Ignore slots with no completed bookings
✅ Use `.distinct()` to avoid counting same slot multiple times
✅ Sum across all time (not just current month)
✅ Precision: 2 decimal places
✅ Format: Decimal hours (e.g., 24.0h = 24 hours)

## Use Cases

### Use Case 1: Student Performance Review
**Scenario**: Manager reviews student's engagement level

**Before**: Only saw number of bookings (not duration)
**After**: Can see total hours spent studying (e.g., "45.5 hours over semester")

**Benefit**: Better metric for student dedication and engagement

### Use Case 2: Tutor Workload Analysis
**Scenario**: Manager evaluates tutor workload for fair scheduling

**Before**: Only saw number of bookings
**After**: Can see total hours tutor was at center (e.g., "120 hours this semester")

**Benefit**: Fair compensation discussions, workload balancing

### Use Case 3: Reporting to Administration
**Scenario**: Manager generates end-of-semester reports

**Before**: Generic booking counts
**After**: Specific hour metrics for both students and tutors

**Benefit**: Professional reports with meaningful metrics

## Testing Checklist

### Student Hours
- [ ] Student with no bookings shows 0 hours
- [ ] Student with 30-min booking shows 0.5 hours
- [ ] Student with multiple bookings sums correctly
- [ ] Hours appear in UI analytics card
- [ ] Hours appear in PDF report
- [ ] Decimal precision is 2 places

### Tutor Hours
- [ ] Tutor with no booked slots shows 0 hours
- [ ] Tutor with 1-hour slot + 15-min booking shows 1 hour
- [ ] Tutor with empty slots doesn't count those hours
- [ ] Multiple bookings in same slot only count slot once
- [ ] Hours appear in UI analytics card
- [ ] Hours appear in PDF report
- [ ] Decimal precision is 2 places

## Example Scenarios

### Student Example
**Student A's COMPLETED Bookings**:
- Booking 1: 9:00-9:30 (30 min) STATUS=COMPLETED → 0.5 hours ✅
- Booking 2: 10:00-11:00 (60 min) STATUS=COMPLETED → 1.0 hour ✅
- Booking 3: 14:00-14:15 (15 min) STATUS=CONFIRMED → 0 hours ❌ (not completed)
- Booking 4: 15:00-15:45 (45 min) STATUS=COMPLETED → 0.75 hours ✅

**Total Study Hours**: 0.5 + 1.0 + 0.75 = **2.25 hours** (2 hours 15 minutes)

### Tutor Example
**Tutor B's Slots**:
- Slot 1 (9:00-10:00): Has 1 COMPLETED booking → Count 1.0 hour ✅
- Slot 2 (10:00-11:00): Has 1 CONFIRMED booking (not completed) → Count 0 hours ❌
- Slot 3 (11:00-12:00): No bookings → Count 0 hours ❌
- Slot 4 (14:00-15:00): Has 2 COMPLETED bookings → Count 1.0 hour ✅

**Total Teaching Hours**: 1.0 + 1.0 = **2.0 hours**

## Future Enhancements

1. **Monthly Breakdown**: Show hours per month chart
2. **Hourly Rate Calculation**: For payroll purposes
3. **Peak Hours Analysis**: When most hours are logged
4. **Comparison Reports**: Compare student hours across cohorts
5. **Export to CSV**: For external analysis
6. **Email Summaries**: Weekly hour summaries to users
