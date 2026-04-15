"""
Service layer for property-related business logic.
"""
from typing import Dict, Any, Optional, Union
from django.contrib.auth.models import User
from properties.models import Property
from properties.helper.property_helper import log_property_change


def merge_property_data(
    existing_property: Property,
    new_data: Dict[str, Any],
    change_source: str = 'csv_upload',
    changed_by: Optional[Union[User, Any]] = None
) -> Property:
    """
    Merge new data into existing property, keeping existing values if new ones are empty.
    
    Args:
        existing_property: The existing property object
        new_data: Dictionary of new field values
        change_source: Source of the data change
        changed_by: User who made the change (optional)
        
    Returns:
        Updated property object
    """
    for field, value in new_data.items():
        if value is not None and value != '':
            old_value = getattr(existing_property, field, None)
            
            # If existing value is empty, use new value
            if not old_value:
                setattr(existing_property, field, value)
                # Log the change
                log_property_change(
                    property_obj=existing_property,
                    field_name=field,
                    old_value=old_value,
                    new_value=value,
                    changed_by=changed_by,
                    change_source=change_source,
                    notes=f'Field populated from {change_source}'
                )
            # For certain fields, prefer newer data
            elif field in ['auction_date_attom', 'property_owner_name_attom', 'value_attom', 'judgment_attom']:
                setattr(existing_property, field, value)
                # Log the change
                log_property_change(
                    property_obj=existing_property,
                    field_name=field,
                    old_value=old_value,
                    new_value=value,
                    changed_by=changed_by,
                    change_source=change_source,
                    notes=f'Field updated from {change_source}'
                )
    
    existing_property.save()
    return existing_property




