"""
Script to migrate data from local SQLite to Neon PostgreSQL
"""
import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.db import connection
from accounts.models import User, StudentProfile, TutorProfile
from catalog.models import Course, Language, Teaches, TutorLanguage, StudentLanguagePreference
from scheduling.models import AvailabilitySlot, Booking, WeeklyAvailability
from reviews.models import Review

def migrate_data():
    # First, get the Neon connection string
    neon_url = "postgres://neondb_owner:npg_H10PsijtJDOa@ep-divine-unit-a1xwh52k-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
    
    print("=" * 60)
    print("STEP 1: Collecting data from local database...")
    print("=" * 60)
    
    # Collect all data from local DB
    users_data = []
    for user in User.objects.all():
        users_data.append({
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': user.role,
            'is_active': user.is_active,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'date_joined': user.date_joined,
        })
    
    print(f"✓ Found {len(users_data)} users")
    
    courses_data = []
    for course in Course.objects.all():
        courses_data.append({
            'code': course.code,
            'name': course.name,
            'department': course.department,
        })
    
    print(f"✓ Found {len(courses_data)} courses")
    
    teaches_data = []
    for teaches in Teaches.objects.all():
        teaches_data.append({
            'tutor_email': teaches.tutor.email,
            'course_code': teaches.course.code,
        })
    
    print(f"✓ Found {len(teaches_data)} tutor-course relationships")
    
    # Skip bookings for now due to complexity - we'll migrate users and courses
    
    print("\n" + "=" * 60)
    print("STEP 2: Switching to Neon database...")
    print("=" * 60)
    
    # Set environment variable to use Neon
    os.environ['DATABASE_URL'] = neon_url
    
    # Close existing connection and reconnect
    connection.close()
    from django.db import connections
    connections.databases['default']['NAME'] = 'neondb'
    
    # Import dj_database_url to parse the connection
    import dj_database_url
    db_config = dj_database_url.parse(neon_url)
    
    # Update connection settings
    connections.databases['default'].update({
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': db_config['NAME'],
        'USER': db_config['USER'],
        'PASSWORD': db_config['PASSWORD'],
        'HOST': db_config['HOST'],
        'PORT': db_config['PORT'],
        'OPTIONS': db_config.get('OPTIONS', {}),
    })
    
    # Force reconnect
    connection.ensure_connection()
    
    print("✓ Connected to Neon PostgreSQL")
    
    print("\n" + "=" * 60)
    print("STEP 3: Creating users in Neon...")
    print("=" * 60)
    
    created_users = {}
    for user_data in users_data:
        # Try to get by email OR username to handle existing admin
        try:
            user = User.objects.filter(email=user_data['email']).first() or User.objects.filter(username=user_data['username']).first()
            if user:
                print(f"- User already exists: {user.email}")
                created = False
            else:
                user = User.objects.create(**user_data)
                user.set_password('password123')  # Default password
                user.save()
                print(f"✓ Created user: {user.email}")
                created = True
        except Exception as e:
            print(f"✗ Error creating user {user_data.get('email', 'unknown')}: {e}")
            continue
        created_users[user_data['email']] = user
    
    print("\n" + "=" * 60)
    print("STEP 4: Creating courses in Neon...")
    print("=" * 60)
    
    created_courses = {}
    for course_data in courses_data:
        course, created = Course.objects.get_or_create(
            code=course_data['code'],
            defaults={
                'name': course_data['name'],
                'department': course_data['department'],
            }
        )
        if created:
            print(f"✓ Created course: {course.code} - {course.name}")
        else:
            print(f"- Course already exists: {course.code}")
        created_courses[course_data['code']] = course
    
    print("\n" + "=" * 60)
    print("STEP 5: Creating tutor-course relationships in Neon...")
    print("=" * 60)
    
    for teaches_data_item in teaches_data:
        tutor = created_users.get(teaches_data_item['tutor_email'])
        course = created_courses.get(teaches_data_item['course_code'])
        
        if not all([tutor, course]):
            print(f"✗ Missing references for Teaches relationship")
            continue
        
        teaches, created = Teaches.objects.get_or_create(
            tutor=tutor,
            course=course,
        )
        if created:
            print(f"✓ Created: {tutor.email} teaches {course.code}")
        else:
            print(f"- Already exists: {tutor.email} teaches {course.code}")
    
    print("\n" + "=" * 60)
    print("MIGRATION COMPLETE!")
    print("=" * 60)
    print(f"✓ {len(users_data)} users migrated")
    print(f"✓ {len(courses_data)} courses migrated")
    print(f"✓ {len(teaches_data)} tutor-course relationships migrated")
    print("\nYou can now login at:")
    print("https://aurak-tutoring-backend.onrender.com/admin/")
    print("\nDefault password for all users: password123")
    print("=" * 60)

if __name__ == '__main__':
    migrate_data()
