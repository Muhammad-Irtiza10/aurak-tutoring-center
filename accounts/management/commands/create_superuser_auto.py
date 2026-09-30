from django.core.management.base import BaseCommand
from accounts.models import User
import os


class Command(BaseCommand):
    help = 'Create a superuser from DJANGO_SUPERUSER_* environment variables (skipped if no password is set)'

    def handle(self, *args, **options):
        username = os.environ.get('DJANGO_SUPERUSER_USERNAME', 'admin')
        email = os.environ.get('DJANGO_SUPERUSER_EMAIL', 'admin@aurak.ac.ae')
        password = os.environ.get('DJANGO_SUPERUSER_PASSWORD')

        if User.objects.filter(username=username).exists():
            self.stdout.write(self.style.WARNING(f'Superuser already exists: {username}'))
            return
        if not password:
            self.stdout.write(self.style.WARNING('DJANGO_SUPERUSER_PASSWORD is not set; skipping superuser creation.'))
            return

        User.objects.create_superuser(
            username=username,
            email=email,
            password=password,
            first_name='Admin',
            last_name='User',
            role='ADMIN'
        )
        self.stdout.write(self.style.SUCCESS(f'Superuser created: {username} ({email})'))
