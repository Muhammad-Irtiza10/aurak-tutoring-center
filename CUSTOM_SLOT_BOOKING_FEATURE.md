# Custom Slot Booking Feature

## Overview
Managers can now create custom availability slots with optional pre-booking for specific students. This allows managers to either:
1. Create **open slots** that any student can book
2. Create **pre-booked slots** for specific students that appear as confirmed on both tutor and student calendars

## Feature Details

### Backend Implementation
**File**: `scheduling/views.py`

#### Endpoint: `POST /api/scheduling/slots/create-custom-slot/`

**Request Parameters**:
- `tutor_id` (required): ID of the tutor
- `start_at` (required): ISO datetime string (e.g., "2025-01-15T09:00:00")
- `end_at` (required): ISO datetime string (e.g., "2025-01-15T10:00:00")
- `student_ids` (optional): Array of student IDs for pre-booking
- `course_id` (optional): Course ID (required if student_ids provided)

**Logic Flow**:
1. Validates user is a MANAGER
2. Validates tutor exists
3. Parses datetime strings with timezone awareness
4. Checks for exact duplicate slots (reactivates if CANCELED)
5. Checks for overlapping OPEN slots
6. Creates availability slot
7. **If students provided**: Creates Booking record(s) with:
   - Main student (first in array)
   - Additional students (stored as email array)
   - Course
   - Status: CONFIRMED
   - Linked to the created slot
8. Returns success message with booking status

**Response Examples**:
```json
// Open slot created
{
  "message": "Open slot created successfully for John Doe",
  "slot": {...},
  "booking_created": false
}

// Booked slot created
{
  "message": "Booked slot created successfully for John Doe with Jane Smith, Bob Johnson",
  "slot": {...},
  "booking_created": true
}
```

**Error Handling**:
- Validates all students exist before creating slot
- Validates course exists before creating booking
- Rolls back slot creation if booking fails
- Returns detailed error messages

### Frontend Implementation
**File**: `frontend/src/pages/ManagerDashboard.jsx`

#### New State Variables:
```javascript
customSlotForm: {
  tutorId: '',
  date: '',
  startTime: '',
  endTime: '',
  studentCount: 0,      // NEW: 0-4
  studentIds: [],       // NEW: Array of selected student IDs
  courseId: ''          // NEW: Selected course ID
}
courses: []             // NEW: List of all courses
```

#### New UI Components:

1. **Student Count Dropdown**:
   - Options: 0 (Open), 1-4 (Pre-booked)
   - Dynamically shows/hides student and course selection

2. **Dynamic Student Dropdowns**:
   - Renders N dropdowns based on studentCount
   - Populated from `analytics.students_list`
   - Prevents selecting same student twice
   - Shows student name and email

3. **Course Dropdown**:
   - Only shown when studentCount > 0
   - Populated from courses API
   - Shows course code and name
   - Required when students selected

4. **Contextual Info Message**:
   - Shows different message based on slot type
   - Open: "any student can book"
   - Booked: "pre-booked, appears on both calendars"

#### API Integration:
```javascript
createCustomSlot(tutorId, startAt, endAt, studentIds = [], courseId = '')
```

#### Validation:
- Tutor selection required
- If students selected, course must be selected
- Students array sliced to match count
- Datetime formatting to ISO string

## User Flow

### Creating an Open Slot:
1. Manager clicks "Add Custom Slot"
2. Selects tutor
3. Selects date and time range
4. Leaves "Number of Students" at 0
5. Clicks "Create Slot"
6. Slot appears as OPEN in tutor's calendar
7. Any student can book it

### Creating a Pre-Booked Slot:
1. Manager clicks "Add Custom Slot"
2. Selects tutor
3. Selects date and time range
4. Selects "Number of Students" (1-4)
5. Selects each student from dropdown
6. Selects course
7. Clicks "Create Slot"
8. Slot appears as CONFIRMED on:
   - Tutor's calendar (booked with student names)
   - Each selected student's calendar (booked session)

## Use Cases

### Use Case 1: Emergency Makeup Session
**Scenario**: Student misses session due to emergency, manager creates makeup slot

**Steps**:
1. Student contacts manager
2. Manager coordinates with tutor for available time
3. Manager creates pre-booked slot for that student
4. Both see confirmed session immediately

### Use Case 2: Special Tutorial Group
**Scenario**: Manager arranges group tutoring for specific students

**Steps**:
1. Manager identifies students needing help in specific course
2. Arranges time with tutor
3. Creates pre-booked slot for 2-4 students
4. All students see the confirmed session

### Use Case 3: Extra Availability
**Scenario**: Tutor has extra time not in weekly schedule

**Steps**:
1. Tutor informs manager of available time
2. Manager creates open slot for that time
3. Any student can book it through normal booking flow

## Technical Notes

### Timezone Handling
- Uses Django's `timezone.make_aware()` for datetime parsing
- Ensures consistent timezone-aware comparisons
- Prevents naive/aware datetime comparison errors

### Database Constraints
- Unique constraint on (tutor_id, start_at, end_at) for AvailabilitySlot
- Reactivates CANCELED slots instead of creating duplicates
- Prevents overlapping OPEN slots for same tutor

### Multi-Student Support
- First student in array becomes main booking holder
- Additional students stored in `additional_students` field as email array
- All students see the booking in their calendar

## Testing Checklist

- [ ] Create open slot (studentCount = 0)
- [ ] Create booked slot with 1 student
- [ ] Create booked slot with 2-4 students
- [ ] Verify open slot appears in tutor calendar
- [ ] Verify booked slot appears in tutor calendar
- [ ] Verify booked slot appears in each student's calendar
- [ ] Verify course is required when students selected
- [ ] Verify cannot select same student twice
- [ ] Verify error handling for invalid tutor
- [ ] Verify error handling for invalid student
- [ ] Verify error handling for invalid course
- [ ] Verify overlapping slot prevention
- [ ] Verify duplicate slot reactivation

## Future Enhancements

1. **Email Notifications**: Send confirmation emails to pre-booked students
2. **Conflict Checking**: Check student schedules for conflicts
3. **Recurring Slots**: Allow creating multiple slots at once
4. **Slot Templates**: Save common configurations
5. **Bulk Import**: Import slots from CSV/Excel
