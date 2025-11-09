"""
Django management command to reset user password by email

Usage:
    python manage.py reset_user_password email@example.com newpassword123
"""

from django.core.management.base import BaseCommand
from accounts.models import User

class Command(BaseCommand):
    help = 'Reset user password by email'

    def add_arguments(self, parser):
        parser.add_argument('email', type=str, help='User email address')
        parser.add_argument('password', type=str, help='New password')

    def handle(self, *args, **options):
        email = options['email']
        password = options['password']
        
        try:
            user = User.objects.get(email=email)
            user.set_password(password)
            user.save()
            
            self.stdout.write(self.style.SUCCESS(
                f'✅ Successfully reset password for user:'
            ))
            self.stdout.write(f'   Username: {user.username}')
            self.stdout.write(f'   Email: {user.email}')
            self.stdout.write(f'   Role: {user.role}')
            self.stdout.write(f'   Name: {user.first_name} {user.last_name}')
            self.stdout.write(self.style.SUCCESS(
                f'\n   You can now login with email: {email}'
            ))
            
        except User.DoesNotExist:
            self.stdout.write(self.style.ERROR(
                f'❌ No user found with email: {email}'
            ))
        except Exception as e:
            self.stdout.write(self.style.ERROR(
                f'❌ Error: {str(e)}'
            ))
