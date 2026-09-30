from django.core.management.base import BaseCommand
from accounts.models import User
import os


class Command(BaseCommand):
    help = 'Create the manager user from MANAGER_* environment variables (skipped if no password is set)'

    def handle(self, *args, **options):
        email = os.environ.get('MANAGER_EMAIL', 'manager@aurak.ac.ae')
        username = os.environ.get('MANAGER_USERNAME', 'manager')
        password = os.environ.get('MANAGER_PASSWORD')

        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f'Manager user already exists: {email}'))
            return
        if not password:
            self.stdout.write(self.style.WARNING('MANAGER_PASSWORD is not set; skipping manager creation.'))
            return

        User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name='Manager',
            last_name='User',
            role='MANAGER'
        )
        self.stdout.write(self.style.SUCCESS(f'Manager user created: {username} ({email})'))
        self.stdout.write(self.style.SUCCESS('Login at: /manager/login'))
