"""
Service layer for heir-related business logic.
"""
from typing import List
from decimal import Decimal
from heirs.models import Heir


def calculate_heir_percentages(heirs: List[Heir]) -> None:
    """
    Calculate ownership percentages for heirs.
    This is a placeholder function that will be implemented based on inheritance laws.
    For now, it distributes equally among living heirs.
    
    Args:
        heirs: List of Heir objects
    """
    living_heirs = [heir for heir in heirs if not heir.is_deceased]
    
    if not living_heirs:
        return
    
    # Equal distribution among living heirs
    percentage_per_heir = Decimal(str(1.0 / len(living_heirs) if living_heirs else 0))
    
    for heir in living_heirs:
        heir.percentage = percentage_per_heir
        heir.save()
    
    # Handle deceased heirs - redistribute their percentage to next responsible person
    for heir in heirs:
        if heir.is_deceased and heir.percentage:
            if heir.next_responsible_person:
                # Add deceased heir's percentage to next responsible person
                current_percentage = Decimal(str(heir.next_responsible_person.percentage or 0))
                deceased_percentage = Decimal(str(heir.percentage))
                heir.next_responsible_person.percentage = current_percentage + deceased_percentage
                heir.next_responsible_person.save()
            # Set deceased heir's percentage to 0
            heir.percentage = Decimal('0')
            heir.save()




