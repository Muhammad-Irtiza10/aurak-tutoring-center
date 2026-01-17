from django.core.management.base import BaseCommand
from accounts.models import User


class Command(BaseCommand):
    help = 'Create a manager user for the approval dashboard'

    def handle(self, *args, **options):
        email = 'manager@aurak.ac.ae'
        username = 'manager'
        password = 'manager123'
        
        if not User.objects.filter(email=email).exists():
            User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name='Manager',
                last_name='User',
                role='MANAGER'
            )
            self.stdout.write(self.style.SUCCESS(f'Manager user created: {username} ({email})'))
            self.stdout.write(self.style.SUCCESS(f'Password: {password}'))
            self.stdout.write(self.style.SUCCESS('Login at: /manager/login'))
        else:
            self.stdout.write(self.style.WARNING(f'Manager user already exists: {email}'))
