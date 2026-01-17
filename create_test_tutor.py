import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from accounts.models import User, TutorProfile

# Create test tutor
try:
    u = User.objects.create_user(
        username='testtutor',
        email='testtutor@test.com',
        password='test123',
        first_name='Test',
        last_name='Tutor',
        role='TUTOR'
    )
    TutorProfile.objects.create(
        user=u,
        bio='Test tutor for photo upload testing',
        experience_years=5
    )
    print('✅ Test tutor created successfully!')
    print('Email: testtutor@test.com')
    print('Password: test123')
except Exception as e:
    print(f'Error: {e}')
