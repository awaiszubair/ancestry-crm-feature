"""
Helper functions for API enrichment operations.
"""
from typing import Optional, List, Any, Union
import json
from properties.models import Property
from property_details.models import PropertyChangeLog
from django.contrib.auth.models import User, AnonymousUser


def log_api_call(
    property_obj: Property,
    api_name: str,
    success: bool,
    error_message: Optional[str] = None,
    changed_by: Optional[Union[User, Any]] = None,
    fields_updated: Optional[List[str]] = None,
    raw_response: Optional[Any] = None,  # Can be str, dict, list, or None
    request_url: Optional[str] = None,
    request_body: Optional[Any] = None,  # Can be str, dict, list, or None
    http_method: Optional[str] = None  # GET, POST, PUT, DELETE, etc.
) -> None:
    """
    Log an API call attempt in the change log.
    
    Args:
        property_obj: The property object
        api_name: Name of the API being called
        success: Whether the API call was successful
        error_message: Error message if call failed
        changed_by: User who initiated the call
        fields_updated: List of field names that were updated
        raw_response: Raw API response (str, dict, list, or None)
        request_url: Full URL that was sent to the API
        request_body: Request body/parameters that were sent (str, dict, list, or None)
        http_method: HTTP method used (GET, POST, PUT, DELETE, etc.)
    """
    # Build structured notes with request info, fields updated, and raw response
    notes_parts: List[str] = []
    
    # Status message
    status_msg = f'API call to {api_name}: {"Success" if success else f"Failed - {error_message}"}'
    notes_parts.append(status_msg)
    
    # HTTP Method section
    if http_method:
        notes_parts.append(f'\nHTTP Method: {http_method.upper()}')
    
    # Request URL section
    if request_url:
        notes_parts.append(f'\nRequest URL: {request_url}')
    
    # Request body/parameters section
    if request_body:
        notes_parts.append('\nRequest Body/Parameters:')
        # Try to format as JSON if it's valid JSON
        if isinstance(request_body, str):
            # Check if request_body is already formatted JSON string
            try:
                # Try to parse and re-format
                parsed = json.loads(request_body)
                notes_parts.append(json.dumps(parsed, indent=2))
            except (json.JSONDecodeError, ValueError):
                # If not valid JSON, just add as-is
                notes_parts.append(request_body)
        elif isinstance(request_body, dict):
            # Format dict as JSON
            try:
                notes_parts.append(json.dumps(request_body, indent=2))
            except (TypeError, ValueError):
                notes_parts.append(str(request_body))
        else:
            # request_body is not a string or dict, try to serialize it
            try:
                notes_parts.append(json.dumps(request_body, indent=2))
            except (TypeError, ValueError):
                # If can't serialize, convert to string
                notes_parts.append(str(request_body))
    
    # Fields updated section
    if fields_updated:
        notes_parts.append(f'\nFields Updated on Platform: {", ".join(fields_updated)}')
    
    # Raw response section
    if raw_response:
        notes_parts.append('\n\nRaw API Response:')
        # Try to format as JSON if it's valid JSON
        if isinstance(raw_response, str):
            # Check if raw_response is already formatted JSON string
            try:
                # Try to parse and re-format
                parsed = json.loads(raw_response)
                notes_parts.append(json.dumps(parsed, indent=2))
            except (json.JSONDecodeError, ValueError):
                # If not valid JSON, just add as-is
                notes_parts.append(raw_response)
        else:
            # raw_response is not a string, try to serialize it
            try:
                notes_parts.append(json.dumps(raw_response, indent=2))
            except (TypeError, ValueError):
                # If can't serialize, convert to string
                notes_parts.append(str(raw_response))
    
    notes = '\n'.join(notes_parts)
    
    PropertyChangeLog.objects.create(
        property=property_obj,
        field_name='api_call',
        old_value=None,
        new_value=api_name,
        changed_by=changed_by,
        change_source=f'{api_name.lower().replace(" ", "_")}_api',
        notes=notes
    )

