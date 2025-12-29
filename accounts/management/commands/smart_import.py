from django.core.management.base import BaseCommand
from django.core import serializers
from django.db import transaction
import json
from pathlib import Path
from django.conf import settings


class Command(BaseCommand):
    help = 'Import data with proper ordering to avoid foreign key conflicts'

    def handle(self, *args, **options):
        file_path = Path(settings.BASE_DIR) / 'data_backup.json'
        
        if not file_path.exists():
            self.stdout.write(self.style.ERROR(f'File not found: {file_path}'))
            return
        
        self.stdout.write(self.style.WARNING('Loading fixture data...'))
        
        with open(file_path, 'r', encoding='utf-8-sig') as f:
            data = json.load(f)
        
        # Group objects by model
        models_order = [
            'auth.group',
            'accounts.user',
            'accounts.studentprofile',
            'accounts.tutorprofile',
            'catalog.subject',
            'catalog.course',
            'catalog.tutor',
            'catalog.tutorsubject',
            'scheduling.availabilityslot',
            'scheduling.weeklyavailability',
            'scheduling.booking',
            'reviews.review',
        ]
        
        objects_by_model = {}
        for obj in data:
            model = obj['model']
            if model not in objects_by_model:
                objects_by_model[model] = []
            objects_by_model[model].append(obj)
        
        self.stdout.write(self.style.SUCCESS(f'Found {len(data)} objects across {len(objects_by_model)} models'))
        
        # Import in order with transaction
        with transaction.atomic():
            # First flush the database
            self.stdout.write(self.style.WARNING('Flushing database...'))
            from django.core.management import call_command
            call_command('flush', '--no-input')
            
            # Import each model in order
            for model in models_order:
                if model in objects_by_model:
                    objects = objects_by_model[model]
                    self.stdout.write(f'Importing {len(objects)} {model} objects...')
                    
                    # Deserialize and save objects
                    for obj_data in serializers.deserialize('json', json.dumps(objects)):
                        try:
                            obj_data.save()
                        except Exception as e:
                            self.stdout.write(self.style.WARNING(f'Skipping object: {e}'))
            
            # Import remaining models not in the order list
            for model, objects in objects_by_model.items():
                if model not in models_order:
                    self.stdout.write(f'Importing {len(objects)} {model} objects...')
                    for obj_data in serializers.deserialize('json', json.dumps(objects)):
                        try:
                            obj_data.save()
                        except Exception as e:
                            self.stdout.write(self.style.WARNING(f'Skipping object: {e}'))
        
        self.stdout.write(self.style.SUCCESS('Data import completed!'))
