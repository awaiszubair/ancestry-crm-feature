"""
Django management command to import data from judgement.xlsx into the CRM database.
"""
from django.core.management.base import BaseCommand
from django.conf import settings
from argparse import ArgumentParser
from pathlib import Path
import pandas as pd
from properties.models import Property
from typing import Dict, Any, Optional


class Command(BaseCommand):
    help = 'Import data from Excel file to database'

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            '--file',
            type=str,
            default='../judgement.xlsx',
            help='Path to Excel file (default: ../judgement.xlsx)'
        )

    def handle(self, *args: tuple, **options: dict) -> None:
        """Import data from Excel file to database"""
        excel_path = options['file']
        
        # Read Excel file
        self.stdout.write(f"Reading Excel file: {excel_path}")
        try:
            df = pd.read_excel(excel_path)
        except FileNotFoundError:
            self.stderr.write(f"Error: File not found: {excel_path}")
            return
        except Exception as e:
            self.stderr.write(f"Error reading Excel file: {e}")
            return
        
        # Map Excel columns to model fields
        column_mapping: Dict[str, str] = {
            'AuctionDate': 'auction_date_attom',
            'BorrowerNameOwner   ': 'property_owner_name_attom',
            'Owner': 'property_owner_name_re_api',
            'PropertyAddressFull': 'property_address',
            'PropertyAddressCity': 'property_address_city',
            'PropertyAddressState': 'property_address_state',
            'CaseNumber': 'case_cause_number',
            'EstimatedValue': 'value_attom',
            'RE API': 'value_re_api',
            'JudgmentAmount': 'judgment_attom',
            'Est Lien': 'estimated_other_liens',
            'Est Equity': 'estimated_equity_attom',
            'Obituary': 'obituary_link'
        }
        
        imported_count = 0
        skipped_count = 0
        
        for index, row in df.iterrows():
            try:
                # Prepare data for Property model
                property_data: Dict[str, Any] = {}
                for excel_col, model_field in column_mapping.items():
                    if excel_col in row:
                        value = row[excel_col]
                        # Handle NaN values
                        if pd.isna(value):
                            value = None
                        # Convert dates
                        elif excel_col == 'AuctionDate' and not pd.isna(value):
                            try:
                                value = pd.to_datetime(value).date()
                            except Exception:
                                value = None
                        property_data[model_field] = value
                
                # Create Property instance
                Property.objects.create(**property_data)
                imported_count += 1
                
            except Exception as e:
                self.stderr.write(f"Error importing row {index}: {e}")
                skipped_count += 1
                continue
        
        self.stdout.write(self.style.SUCCESS(f"\nImport complete!"))
        self.stdout.write(f"Imported: {imported_count} records")
        self.stdout.write(f"Skipped: {skipped_count} records")

