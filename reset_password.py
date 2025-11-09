# Reset Password Script for Old Accounts

"""
This script helps reset passwords for existing tutor/student accounts
that were created before the new authentication system.

Usage:
    python reset_password.py
"""

from accounts.models import User

def reset_password():
    email = input("Enter the email address of the account: ")
    new_password = input("Enter the new password: ")
    
    try:
        user = User.objects.get(email=email)
        user.set_password(new_password)
        user.save()
        print(f"✅ Password successfully reset for {user.username} ({user.email})")
        print(f"   Role: {user.role}")
        print(f"   You can now login with email: {email} and the new password")
    except User.DoesNotExist:
        print(f"❌ No user found with email: {email}")
    except Exception as e:
        print(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    # This needs to be run with Django shell
    print("Please run this script using Django shell:")
    print("python manage.py shell < reset_password.py")
    print("\nOr use the interactive shell:")
    print("python manage.py shell")
    print("Then copy and paste the reset_password() function")
