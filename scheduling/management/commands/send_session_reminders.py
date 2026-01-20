from django.core.management.base import BaseCommand
from django.core.mail import send_mail
from django.utils import timezone
from datetime import timedelta
from scheduling.models import Booking
from accounts.models import User


class Command(BaseCommand):
    help = 'Send reminder emails for sessions starting in 1 hour'

    def handle(self, *args, **options):
        now = timezone.now()
        
        # Find bookings starting in 55-65 minutes (1 hour with 5-minute buffer)
        start_window = now + timedelta(minutes=55)
        end_window = now + timedelta(minutes=65)
        
        bookings = Booking.objects.filter(
            start_at__gte=start_window,
            start_at__lte=end_window,
            status='CONFIRMED',
            reminder_sent=False
        ).select_related('student', 'tutor', 'course')
        
        count = 0
        for booking in bookings:
            try:
                # Send email to student
                student_email_sent = self.send_student_reminder(booking)
                
                # Send email to tutor
                tutor_email_sent = self.send_tutor_reminder(booking)
                
                # Send emails to additional students if any
                additional_emails_sent = self.send_additional_students_reminders(booking)
                
                # Mark reminder as sent only if at least one email succeeded
                if student_email_sent or tutor_email_sent or additional_emails_sent:
                    booking.reminder_sent = True
                    booking.save()
                    count += 1
                    self.stdout.write(
                        self.style.SUCCESS(
                            f'Reminder sent for booking #{booking.id} - '
                            f'{booking.student.first_name} with {booking.tutor.first_name}'
                        )
                    )
            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f'Failed to send reminder for booking #{booking.id}: {str(e)}')
                )
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully sent {count} session reminders')
        )
    
    def send_student_reminder(self, booking):
        """Send reminder email to the main student"""
        try:
            send_mail(
                subject=f'Reminder: Tutoring Session in 1 Hour - {booking.course.name}',
                message=f'''Hello {booking.student.first_name},

This is a reminder that you have a tutoring session starting in 1 hour.

Session Details:
• Tutor: {booking.tutor.first_name} {booking.tutor.last_name}
• Course: {booking.course.name}
• Date & Time: {booking.start_at.strftime('%B %d, %Y at %I:%M %p')}
• Duration: {int((booking.end_at - booking.start_at).total_seconds() / 60)} minutes

Please be on time and prepared for your session.

Good luck with your learning!

AURAK Tutoring Center
                ''',
                from_email="noreply@aurak.tutoring",
                recipient_list=[booking.student.email],
                fail_silently=False,
            )
            return True
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Failed to send student email: {str(e)}'))
            return False
    
    def send_tutor_reminder(self, booking):
        """Send reminder email to the tutor"""
        try:
            # Get all students for this session
            all_students = [f"{booking.student.first_name} {booking.student.last_name}"]
            
            # Add additional students if any
            if booking.additional_students:
                for email in booking.additional_students:
                    try:
                        student = User.objects.get(email=email, role='STUDENT')
                        all_students.append(f"{student.first_name} {student.last_name}")
                    except User.DoesNotExist:
                        pass
            
            students_text = ', '.join(all_students) if len(all_students) > 1 else all_students[0]
            
            send_mail(
                subject=f'Reminder: Tutoring Session in 1 Hour - {booking.course.name}',
                message=f'''Hello {booking.tutor.first_name},

This is a reminder that you have a tutoring session starting in 1 hour.

Session Details:
• Student(s): {students_text}
• Course: {booking.course.name}
• Date & Time: {booking.start_at.strftime('%B %d, %Y at %I:%M %p')}
• Duration: {int((booking.end_at - booking.start_at).total_seconds() / 60)} minutes

Please be prepared and on time for your session.

Thank you for your dedication to teaching!

AURAK Tutoring Center
                ''',
                from_email="noreply@aurak.tutoring",
                recipient_list=[booking.tutor.email],
                fail_silently=False,
            )
            return True
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Failed to send tutor email: {str(e)}'))
            return False
    
    def send_additional_students_reminders(self, booking):
        """Send reminder emails to additional students in the group session"""
        if not booking.additional_students:
            return False
        
        sent_count = 0
        for email in booking.additional_students:
            try:
                student = User.objects.get(email=email, role='STUDENT')
                
                send_mail(
                    subject=f'Reminder: Tutoring Session in 1 Hour - {booking.course.name}',
                    message=f'''Hello {student.first_name},

This is a reminder that you have a tutoring session starting in 1 hour.

Session Details:
• Tutor: {booking.tutor.first_name} {booking.tutor.last_name}
• Course: {booking.course.name}
• Date & Time: {booking.start_at.strftime('%B %d, %Y at %I:%M %p')}
• Duration: {int((booking.end_at - booking.start_at).total_seconds() / 60)} minutes

This is a group session booked by {booking.student.first_name} {booking.student.last_name}.

Please be on time and prepared for your session.

Good luck with your learning!

AURAK Tutoring Center
                    ''',
                    from_email="noreply@aurak.tutoring",
                    recipient_list=[email],
                    fail_silently=False,
                )
                sent_count += 1
            except User.DoesNotExist:
                self.stdout.write(self.style.WARNING(f'Student with email {email} not found'))
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'Failed to send email to {email}: {str(e)}'))
        
        return sent_count > 0
