"""
Django management command to import data from JSON fixtures into database.
Run this command after deploying to production.
"""
from django.core.management.base import BaseCommand
from django.core.management import call_command
from django.conf import settings
from django.contrib.auth.models import User
from argparse import ArgumentParser
from pathlib import Path
from properties.models import Property
from platform_settings.models import ApiConfiguration
from users.models import UserProfile
from typing import Optional


class Command(BaseCommand):
    help = 'Import data from JSON fixtures'

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            '--file',
            '-f',
            type=str,
            default=None,
            help='Path to JSON data file (default: data_exports/all_data.json)'
        )

    def handle(self, *args: tuple, **options: dict) -> None:
        """Import data from JSON fixtures."""
        data_file_raw = options.get('file')
        data_file: Optional[str] = str(data_file_raw) if data_file_raw is not None else None
        base_dir = Path(__file__).resolve().parent.parent.parent.parent
        
        if data_file is None:
            # Default to combined export file
            data_file = str(base_dir / 'data_exports' / 'all_data.json')
        
        data_file_path = Path(data_file)
        
        if not data_file_path.exists():
            self.stderr.write(f"Error: Data file not found: {data_file_path}")
            self.stdout.write("\nAvailable export files:")
            exports_dir = base_dir / 'data_exports'
            if exports_dir.exists():
                for f in exports_dir.glob('*.json'):
                    self.stdout.write(f"  - {f}")
            return
        
        self.stdout.write(f"Importing data from: {data_file_path}")
        self.stdout.write("This will add data to your existing database...")
        
        # Confirm if in production
        if not settings.DEBUG:
            response = input("You are in PRODUCTION mode. Continue? (yes/no): ")
            if response.lower() != 'yes':
                self.stdout.write("Import cancelled.")
                return
        
        try:
            # Use loaddata command
            call_command('loaddata', str(data_file_path), verbosity=2)
            self.stdout.write(self.style.SUCCESS("\n✓ Data import completed successfully!"))
            
            # Show summary
            self.stdout.write("\nDatabase Summary:")
            self.stdout.write(f"  Users: {User.objects.count()}")
            self.stdout.write(f"  Properties: {Property.objects.count()}")
            self.stdout.write(f"  User Profiles: {UserProfile.objects.count()}")
            self.stdout.write(f"  API Configurations: {ApiConfiguration.objects.count()}")
            
        except Exception as e:
            self.stderr.write(f"\n✗ Error importing data: {e}")
            self.stdout.write("\nTroubleshooting:")
            self.stdout.write("  1. Make sure the database is accessible")
            self.stdout.write("  2. Check that all migrations have been run")
            self.stdout.write("  3. Verify the JSON file is valid")

