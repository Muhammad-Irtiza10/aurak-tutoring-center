from django.core.management.base import BaseCommand

from accounts.models import User

# Passwords that were published in this repository's history (e.g. set by migrate_to_neon.py).
KNOWN_PUBLIC_PASSWORDS = ["password123", "admin123", "manager123"]


class Command(BaseCommand):
    help = "Disable passwords that were published in the repo; affected users reset theirs via 'Forgot password'."

    def handle(self, *args, **options):
        locked = 0
        for user in User.objects.filter(is_active=True).exclude(password="").iterator():
            if user.password.startswith("!"):
                continue
            if any(user.check_password(p) for p in KNOWN_PUBLIC_PASSWORDS):
                user.set_unusable_password()
                user.save(update_fields=["password"])
                locked += 1
                self.stdout.write(f"Locked account with a published password: user id {user.pk}")
        self.stdout.write(self.style.SUCCESS(f"Accounts locked: {locked}"))
