"""
Helper functions for property-related operations.
"""
from typing import Optional, Union, Any
from properties.models import Property
from property_details.models import PropertyChangeLog
from django.contrib.auth.models import User


def normalize_address(address: Optional[str]) -> str:
    """
    Normalize address for comparison (lowercase, strip, remove extra spaces).
    
    Args:
        address: The address string to normalize
        
    Returns:
        Normalized address string
    """
    if not address:
        return ''
    return ' '.join(address.lower().strip().split())


def find_duplicate_property(
    property_address: Optional[str],
    property_address_city: Optional[str],
    property_address_state: Optional[str]
) -> Optional[Property]:
    """
    Find existing property with matching address.
    
    Args:
        property_address: The property address
        property_address_city: The property city
        property_address_state: The property state
        
    Returns:
        Property object if found, None otherwise
    """
    if not property_address:
        return None
    
    # Try to find by exact normalized address match
    properties = Property.objects.filter(
        property_address__iexact=property_address
    )
    
    if property_address_city:
        properties = properties.filter(property_address_city__iexact=property_address_city)
    if property_address_state:
        properties = properties.filter(property_address_state__iexact=property_address_state)
    
    return properties.first()


def log_property_change(
    property_obj: Property,
    field_name: str,
    old_value: Optional[str],
    new_value: Optional[str],
    changed_by: Optional[Union[User, Any]] = None,
    change_source: str = 'user',
    notes: Optional[str] = None
) -> None:
    """
    Helper function to log property changes.
    
    Args:
        property_obj: The property object
        field_name: Name of the field that changed
        old_value: Previous value
        new_value: New value
        changed_by: User who made the change (optional)
        change_source: Source of the change (default: 'user')
        notes: Additional notes (optional)
    """
    # Convert values to strings for storage
    old_val_str = str(old_value) if old_value is not None else None
    new_val_str = str(new_value) if new_value is not None else None
    
    # Only log if values actually changed
    if old_val_str != new_val_str:
        PropertyChangeLog.objects.create(
            property=property_obj,
            field_name=field_name,
            old_value=old_val_str,
            new_value=new_val_str,
            changed_by=changed_by,
            change_source=change_source,
            notes=notes
        )

