"""
Django management command to export data from local database to JSON fixtures.
Run this command before deploying to production.
"""
from django.core.management.base import BaseCommand
from django.core.management import call_command
from argparse import ArgumentParser
from pathlib import Path
from typing import List, Tuple


class Command(BaseCommand):
    help = 'Export all data to JSON fixtures'

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            '--output-dir',
            type=str,
            default='data_exports',
            help='Directory to save exported files (default: data_exports)'
        )

    def handle(self, *args: tuple, **options: dict) -> None:
        """Export all data to JSON fixtures."""
        self.stdout.write("Starting data export...")
        
        # Create exports directory
        base_dir = Path(__file__).resolve().parent.parent.parent.parent
        output_dir = str(options.get('output_dir', 'data_exports'))
        exports_dir = base_dir / output_dir
        exports_dir.mkdir(exist_ok=True)
        
        # Export all models
        models_to_export: List[Tuple[str, str]] = [
            ('auth.user', 'users.json'),
            ('properties.property', 'properties.json'),
            ('properties.apiconfiguration', 'api_configurations.json'),
            ('properties.userprofile', 'user_profiles.json'),
            ('properties.propertychangelog', 'change_logs.json'),
            ('properties.propertynote', 'property_notes.json'),
        ]
        
        exported_files: List[Path] = []
        
        for model_path, filename in models_to_export:
            try:
                output_file = exports_dir / filename
                self.stdout.write(f"Exporting {model_path} to {filename}...")
                call_command('dumpdata', model_path, 
                           output=str(output_file),
                           indent=2,
                           natural_foreign=True,
                           natural_primary=True)
                
                # Check if file was created and has content
                if output_file.exists() and output_file.stat().st_size > 2:  # More than just "[]"
                    exported_files.append(output_file)
                    self.stdout.write(self.style.SUCCESS(f"✓ Exported {model_path} ({output_file.stat().st_size} bytes)"))
                else:
                    self.stdout.write(self.style.WARNING(f"⚠ No data found for {model_path}"))
                    if output_file.exists():
                        output_file.unlink()  # Remove empty file
            except Exception as e:
                self.stderr.write(f"✗ Error exporting {model_path}: {e}")
        
        # Create a combined export file
        if exported_files:
            combined_file = exports_dir / 'all_data.json'
            self.stdout.write(f"\nCreating combined export file...")
            
            with open(combined_file, 'w') as outfile:
                outfile.write('[\n')
                for i, file_path in enumerate(exported_files):
                    with open(file_path, 'r') as infile:
                        content = infile.read().strip()
                        # Remove brackets and add comma if not last
                        if content.startswith('[') and content.endswith(']'):
                            content = content[1:-1].strip()
                        
                        if content:
                            outfile.write(content)
                            if i < len(exported_files) - 1:
                                outfile.write(',\n')
                outfile.write('\n]')
            
            self.stdout.write(self.style.SUCCESS(f"✓ Combined export created: {combined_file}"))
            self.stdout.write(f"\nExport complete! Files saved to: {exports_dir}")
            self.stdout.write(f"\nTotal files exported: {len(exported_files)}")
            self.stdout.write(f"\nTo import this data in production, use:")
            self.stdout.write(f"  python manage.py import_data")
        else:
            self.stdout.write(self.style.WARNING("\n⚠ No data was exported. Make sure you have data in your local database."))

