# Generated migration for adding actual_duration_minutes field

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('scheduling', '0009_booking_reminder_sent'),
    ]

    operations = [
        migrations.AddField(
            model_name='booking',
            name='actual_duration_minutes',
            field=models.PositiveIntegerField(blank=True, help_text='Actual session duration in minutes (tutor-reported)', null=True),
        ),
    ]
