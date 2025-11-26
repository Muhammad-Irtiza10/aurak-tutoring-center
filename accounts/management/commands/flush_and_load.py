from django.core.management.base import BaseCommand
from django.core.management import call_command


class Command(BaseCommand):
    help = 'Flush database and reload data from fixture'

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING('Flushing database...'))
        call_command('flush', '--no-input')
        self.stdout.write(self.style.SUCCESS('Database flushed successfully'))
        
        self.stdout.write(self.style.WARNING('Loading data from fixture...'))
        call_command('loaddata', 'data_backup.json')
        self.stdout.write(self.style.SUCCESS('Data loaded successfully'))
