"""
Django management command to display imported data from the database.
"""
from django.core.management.base import BaseCommand
from properties.models import Property


class Command(BaseCommand):
    help = 'Display imported properties from the database'

    def handle(self, *args: tuple, **options: dict) -> None:
        """Display imported properties"""
        total = Property.objects.count()
        self.stdout.write(f"\n{'='*80}")
        self.stdout.write(f"Total Properties Imported: {total}")
        self.stdout.write(f"{'='*80}\n")
        
        # Show first 20 records
        properties = Property.objects.all()[:20]
        
        for i, prop in enumerate(properties, 1):
            self.stdout.write(f"{i}. Property ID: {prop.id}")  # type: ignore[attr-defined]
            self.stdout.write(f"   Address: {prop.property_address or 'N/A'}")
            self.stdout.write(f"   City: {prop.property_address_city or 'N/A'}, State: {prop.property_address_state or 'N/A'}")
            self.stdout.write(f"   Owner: {prop.property_owner_name_attom or 'N/A'}")
            self.stdout.write(f"   Case Number: {prop.case_cause_number or 'N/A'}")
            self.stdout.write(f"   Estimated Value: ${prop.value_attom:,.0f}" if prop.value_attom else "   Estimated Value: N/A")
            self.stdout.write(f"   Judgment: ${prop.judgment_attom:,.0f}" if prop.judgment_attom else "   Judgment: N/A")
            self.stdout.write(f"   Estimated Equity: ${prop.estimated_equity_attom:,.0f}" if prop.estimated_equity_attom else "   Estimated Equity: N/A")
            self.stdout.write(f"   Obituary: {prop.obituary_link or 'N/A'}")
            self.stdout.write(f"   Archived: {'Yes' if prop.archived else 'No'}")
            self.stdout.write("-" * 80)
        
        if total > 20:
            self.stdout.write(f"\n... and {total - 20} more records")
        
        # Show summary statistics
        self.stdout.write(f"\n{'='*80}")
        self.stdout.write("Summary Statistics:")
        self.stdout.write(f"{'='*80}")
        
        with_equity = Property.objects.exclude(estimated_equity_attom__isnull=True).exclude(estimated_equity_attom=0).count()
        with_judgment = Property.objects.exclude(judgment_attom__isnull=True).exclude(judgment_attom=0).count()
        with_obituary = Property.objects.exclude(obituary_link__isnull=True).exclude(obituary_link='').count()
        
        self.stdout.write(f"Properties with Estimated Equity: {with_equity}")
        self.stdout.write(f"Properties with Judgment: {with_judgment}")
        self.stdout.write(f"Properties with Obituary Link: {with_obituary}")
        self.stdout.write(f"Archived Properties: {Property.objects.filter(archived=True).count()}")
        self.stdout.write(f"Active Properties: {Property.objects.filter(archived=False).count()}")

