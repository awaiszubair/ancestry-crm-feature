"""
Selectors for property_details app.
Selectors handle data fetching with optimized queries to avoid N+1 problems.
"""
from typing import List
from django.db.models import QuerySet
from .models import PropertyNote
from properties.models import Property


def get_property_notes(property_obj: Property) -> QuerySet[PropertyNote]:
    """
    Get all notes for a property with optimized query using select_related.
    
    Args:
        property_obj: The Property instance to get notes for
        
    Returns:
        QuerySet of PropertyNote objects with created_by user prefetched
    """
    return PropertyNote.objects.filter(
        property=property_obj
    ).select_related('created_by').prefetch_related('attachments').order_by('-created_at')


