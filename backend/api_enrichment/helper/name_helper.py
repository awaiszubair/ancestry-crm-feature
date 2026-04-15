"""
Helper functions for name parsing and ownership calculations.
"""
from typing import Optional, Dict, List, Any
from decimal import Decimal
from properties.models import Property


def parse_owner_name(full_name: str) -> Dict[str, Optional[str]]:
    """Parse owner name into first, middle, last name components"""
    parts = full_name.strip().split()
    if len(parts) == 0:
        return {'first': None, 'middle': None, 'last': None}
    elif len(parts) == 1:
        return {'first': parts[0], 'middle': None, 'last': None}
    elif len(parts) == 2:
        return {'first': parts[0], 'middle': None, 'last': parts[1]}
    else:
        return {'first': parts[0], 'middle': ' '.join(parts[1:-1]), 'last': parts[-1]}


def calculate_fractional_ownership(property_obj: Property, enformion_relatives: List[Dict[str, Any]]) -> None:
    """Calculate fractional ownership by matching Enformion relatives to obituary-listed heirs"""
    # Get heirs from obituary (heir_1_name, heir_2_name, heir_3_name)
    obituary_heirs: List[Dict[str, Any]] = []
    if property_obj.heir_1_name:
        obituary_heirs.append({
            'name': property_obj.heir_1_name,
            'ownership': property_obj.heir_1_ownership,
            'field_prefix': 'heir_1'
        })
    if property_obj.heir_2_name:
        obituary_heirs.append({
            'name': property_obj.heir_2_name,
            'ownership': property_obj.heir_2_ownership,
            'field_prefix': 'heir_2'
        })
    if property_obj.heir_3_name:
        obituary_heirs.append({
            'name': property_obj.heir_3_name,
            'ownership': property_obj.heir_3_ownership,
            'field_prefix': 'heir_3'
        })
    
    if not obituary_heirs:
        return  # No obituary heirs to match
    
    # Match Enformion relatives to obituary heirs
    for obit_heir in obituary_heirs:
        obit_name_lower = obit_heir['name'].lower().strip()
        
        # Try to find matching relative from Enformion
        matched_relative = None
        for relative in enformion_relatives:
            rel_name = relative.get('name', '')
            if rel_name and rel_name.lower().strip() == obit_name_lower:
                matched_relative = relative
                break
        
        # Parse ownership percentage from obituary
        ownership_str = obit_heir.get('ownership', '')
        if ownership_str:
            # Try to extract percentage (e.g., "33.33%", "1/3", "0.3333")
            try:
                if '%' in ownership_str:
                    percentage = float(ownership_str.replace('%', '').strip()) / 100.0
                elif '/' in ownership_str:
                    # Handle fractions like "1/3"
                    parts = ownership_str.split('/')
                    if len(parts) == 2:
                        numerator = float(parts[0].strip())
                        denominator = float(parts[1].strip())
                        percentage = numerator / denominator if denominator != 0 else 0.0
                    else:
                        percentage = float(ownership_str)
                else:
                    percentage = float(ownership_str)
                    if percentage > 1.0:
                        percentage = percentage / 100.0
                
                # Update fractional ownership field
                field_name = f"fractional_ownership_{obit_heir['field_prefix']}"
                setattr(property_obj, field_name, Decimal(str(percentage)))
            except (ValueError, TypeError):
                # If parsing fails, try to distribute equally among obituary heirs
                equal_share = Decimal('1.0') / Decimal(str(len(obituary_heirs)))
                field_name = f"fractional_ownership_{obit_heir['field_prefix']}"
                setattr(property_obj, field_name, equal_share)
