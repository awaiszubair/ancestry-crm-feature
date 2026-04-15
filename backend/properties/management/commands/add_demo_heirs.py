"""
Django management command to add demo heirs to a property for demonstration purposes.
"""
from django.core.management.base import BaseCommand
from argparse import ArgumentParser
from properties.models import Property
from heirs.models import Heir
from decimal import Decimal
from typing import Optional, List, Dict, Any


class Command(BaseCommand):
    help = 'Add demo heirs to a property for demonstration purposes'

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            'property_id',
            type=int,
            nargs='?',
            default=None,
            help='Property ID (if not provided, uses the first property in the database)'
        )

    def handle(self, *args: tuple, **options: dict) -> None:
        """Add demo heirs to a property"""
        property_id_raw = options.get('property_id')
        property_id: Optional[int] = property_id_raw if isinstance(property_id_raw, int) else None
        
        if property_id:
            try:
                property_obj = Property.objects.get(id=property_id)
            except Property.DoesNotExist:
                self.stderr.write(f"Property with ID {property_id} not found.")
                return
        else:
            # Get the first property
            property_obj_raw = Property.objects.first()
            if not property_obj_raw:
                self.stderr.write("No properties found in the database.")
                return
            property_obj = property_obj_raw
        
        self.stdout.write(f"Adding demo heirs to property: {property_obj.property_address or 'No Address'} (ID: {property_obj.id})")  # type: ignore[attr-defined]
        
        # Check if heirs already exist
        existing_heirs = Heir.objects.filter(property=property_obj)
        if existing_heirs.exists():
            self.stdout.write(f"Property already has {existing_heirs.count()} heir(s). Deleting existing heirs...")
            existing_heirs.delete()
        
        # Create demo heirs
        demo_heirs: List[Dict[str, Any]] = [
            {
                'name': 'Sarah Johnson',
                'relationship': 'child',
                'relationship_label': 'Child 1',
                'age': 45,
                'states': 'IN, IL',
                'address': '123 Main Street, Indianapolis, IN 46202',
                'phone': '(317) 555-0123',
                'percentage': Decimal('0.3333'),
                'notes': 'Primary contact. Very responsive to communications.',
                'is_deceased': False,
            },
            {
                'name': 'Michael Johnson',
                'relationship': 'child',
                'relationship_label': 'Child 2',
                'age': 42,
                'states': 'CA, NY',
                'address': '456 Oak Avenue, Los Angeles, CA 90001',
                'phone': '(213) 555-0456',
                'percentage': Decimal('0.3333'),
                'notes': 'Lives on West Coast. Prefers email communication.',
                'is_deceased': False,
            },
            {
                'name': 'Emily Johnson-Williams',
                'relationship': 'child',
                'relationship_label': 'Child 3',
                'age': 38,
                'states': 'TX, FL',
                'address': '789 Pine Road, Austin, TX 78701',
                'phone': '(512) 555-0789',
                'percentage': Decimal('0.3334'),  # Slightly more to make it 100%
                'notes': 'Recently moved to Texas. Hard to reach by phone.',
                'is_deceased': False,
            },
        ]
        
        created_heirs: List[Heir] = []
        for heir_data in demo_heirs:
            heir = Heir.objects.create(
                property=property_obj,
                **heir_data
            )
            created_heirs.append(heir)
            percentage_value = float(heir.percentage) if heir.percentage else 0.0
            self.stdout.write(f"  ✓ Created heir: {heir.name} ({heir.relationship_label}) - {percentage_value * 100:.2f}%")
        
        self.stdout.write(self.style.SUCCESS(f"\nSuccessfully added {len(created_heirs)} demo heirs to property ID {property_obj.id}"))  # type: ignore[attr-defined]
        self.stdout.write(f"Property address: {property_obj.property_address or 'N/A'}")
        self.stdout.write(f"Total ownership percentage: {sum(float(h.percentage or 0) for h in created_heirs) * 100:.2f}%")

