from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework.permissions import IsAuthenticated
from typing import Any

from properties.models import (
    Property,
    PROPERTY_STATUS_CHOICES,
    OCCUPANCY_STATUS_CHOICES,
    LEAD_TYPE_CHOICES,
)
from properties.serializers import PropertySerializer
from notifications.services.notification_service import create_notification
from .models import PropertyNote, PropertyChangeLog
from .serializers import PropertyNoteSerializer, PropertyChangeLogSerializer
from .selectors import get_property_notes
from .services import note_create, note_update, note_delete
from properties.helper.property_helper import log_property_change
from django.contrib.auth.models import User
from typing import Optional


def _get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_property_change_logs(request: Request, property_id: int) -> Response:
    """Get change logs for a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        change_logs = PropertyChangeLog.objects.filter(property=property_obj).order_by('-created_at')
        serializer = PropertyChangeLogSerializer(change_logs, many=True)
        return Response({'results': serializer.data})
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_last_api_run_status(request: Request, property_id: int) -> Response:
    """Get the last run status for each API for a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        
        # Map API names to their display names and possible change_source values
        # The change_source is generated from API_NAME in enrichment_helper.py
        api_configs = {
            'attom': {
                'display_name': 'Pre-Data API',
                'change_sources': ['pre-data_api_api', 'attom_api'],  # Try both possible formats
            },
            'reapi': {
                'display_name': 'RE API',
                'change_sources': ['re_api_api', 'reapi'],
            },
            'doxpop': {
                'display_name': 'Court Records API',
                'change_sources': ['court_records_api_api', 'doxpop_api'],
            },
            'enformion': {
                'display_name': 'Skip Trace API',
                'change_sources': ['skip_trace_api_api', 'enformion_api'],
            },
        }
        
        result: dict[str, Any] = {}
        
        # Get last API call for each API
        for api_name, config in api_configs.items():
            # Try to find by change_source first
            last_call = None
            for change_source in config['change_sources']:
                last_call = PropertyChangeLog.objects.filter(
                    property=property_obj,
                    field_name='api_call',
                    change_source=change_source
                ).order_by('-created_at').first()
                if last_call:
                    break
            
            # If not found by change_source, try by new_value (which contains the API name)
            if not last_call:
                last_call = PropertyChangeLog.objects.filter(
                    property=property_obj,
                    field_name='api_call',
                    new_value=config['display_name']
                ).order_by('-created_at').first()
            
            if last_call:
                # Parse the notes to extract success status
                notes = last_call.notes or ''
                # Notes format: "API call to {api_name}: Success" or "API call to {api_name}: Failed - {error_message}"
                success = False
                error_message = None
                
                if ':' in notes:
                    # Get the part after the colon, but only the first line
                    # This handles cases where notes have multiple lines like:
                    # "API call to RE API: Success\nFields Updated on Platform: ...\nRaw API Response: ..."
                    after_colon_full = notes.split(':', 1)[1]
                    # Get only the first line after the colon
                    after_colon = after_colon_full.split('\n')[0].strip()
                    
                    # Check for "Failed" first (more specific) - this handles cases like "Failed - Pre-Data API error: 400 - SuccessWithoutResult"
                    if 'Failed -' in after_colon:
                        # Extract error message
                        parts = after_colon.split('Failed -', 1)
                        if len(parts) > 1:
                            error_message = parts[1].strip()
                        success = False
                    # Only mark as success if it explicitly says ": Success" (exact match, not "SuccessWithoutResult" or similar)
                    # The format is "API call to {api_name}: Success" so after colon should be exactly "Success"
                    elif after_colon == 'Success':
                        success = True
                    else:
                        # Default to failure if we can't determine (includes cases like "SuccessWithoutResult" in error messages)
                        success = False
                
                result[api_name] = {
                    'success': success,
                    'error_message': error_message,
                    'last_run_at': last_call.created_at.isoformat(),
                    'changed_by_email': last_call.changed_by.email if last_call.changed_by else None,
                    'changed_by_name': last_call.changed_by.get_full_name() if last_call.changed_by and last_call.changed_by.get_full_name() else (last_call.changed_by.email if last_call.changed_by else None),
                }
            else:
                result[api_name] = None
        
        return Response(result)
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_property_detail(request: Request, property_id: int) -> Response:
    """Get a specific property detail"""
    try:
        property_obj = Property.objects.get(id=property_id)
        serializer = PropertySerializer(property_obj)
        return Response(serializer.data)
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_property_detail(request: Request, property_id: int) -> Response:
    """Update a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        old_data = PropertySerializer(property_obj).data
        old_assigned_to_ids = list(property_obj.assigned_to.values_list('id', flat=True))
        
        # Extract assigned_to from request data (it's a ManyToManyField)
        assigned_to_ids = request.data.get('assigned_to', [])
        if not isinstance(assigned_to_ids, list):
            assigned_to_ids = [assigned_to_ids] if assigned_to_ids else []
        
        # Remove assigned_to from request.data for serializer
        data_for_serializer = {k: v for k, v in request.data.items() if k != 'assigned_to'}
        
        # Normalize status: backend only accepts current choices; coerce to string and map old/unknown to 'new'
        valid_values = {choice[0] for choice in PROPERTY_STATUS_CHOICES}
        if 'status' in data_for_serializer:
            raw = data_for_serializer['status']
            value = str(raw).strip().lower() if raw is not None and raw != '' else None
            data_for_serializer['status'] = value if value in valid_values else 'new'

        # Normalize choice fields: only accept valid values or clear to null/blank
        valid_occupancy = {c[0] for c in OCCUPANCY_STATUS_CHOICES}
        if 'occupancy_status' in data_for_serializer:
            raw = data_for_serializer['occupancy_status']
            val = str(raw).strip().lower() if raw is not None and raw != '' else None
            data_for_serializer['occupancy_status'] = val if val in valid_occupancy else None

        valid_lead_types = {c[0] for c in LEAD_TYPE_CHOICES}
        if 'lead_type' in data_for_serializer:
            raw = data_for_serializer['lead_type']
            val = str(raw).strip().lower() if raw is not None and raw != '' else None
            data_for_serializer['lead_type'] = val if val in valid_lead_types else None

        if 'active_or_recent_mls_listing' in data_for_serializer:
            raw = data_for_serializer['active_or_recent_mls_listing']
            val = str(raw).strip().lower() if raw is not None and raw != '' else None
            data_for_serializer['active_or_recent_mls_listing'] = val if val in ('y', 'n') else None

        # Update the property
        serializer = PropertySerializer(property_obj, data=data_for_serializer, partial=True)
        if serializer.is_valid():
            serializer.save()
            
            # Handle assigned_to ManyToManyField separately
            if 'assigned_to' in request.data:
                # Convert to integers, filter invalid IDs, and dedupe to avoid duplicate rows
                seen: set[int] = set()
                user_ids = []
                for uid in assigned_to_ids:
                    if not uid:
                        continue
                    try:
                        i = int(uid)
                        if i not in seen:
                            seen.add(i)
                            user_ids.append(i)
                    except (ValueError, TypeError):
                        pass
                property_obj.assigned_to.set(user_ids)
            
            # Get updated data
            property_obj.refresh_from_db()
            new_data = PropertySerializer(property_obj).data
            
            # Log all changed fields
            old_status = old_data.get('status')
            new_status = new_data.get('status')
            status_changed = old_status != new_status
            
            for field_name in old_data.keys():
                if field_name not in ['id', 'created_at', 'updated_at', 'assigned_to', 'family_tree']:
                    old_value = old_data.get(field_name)
                    new_value = new_data.get(field_name)
                    
                    # Handle date fields
                    if 'date' in field_name.lower():
                        old_value = str(old_value) if old_value else None
                        new_value = str(new_value) if new_value else None
                    
                    changed_by = _get_user_from_request(request)
                    log_property_change(
                        property_obj=property_obj,
                        field_name=field_name,
                        old_value=old_value,
                        new_value=new_value,
                        changed_by=changed_by,
                        change_source='user',
                        notes=f'Updated via property detail page'
                    )
            
            # Create notifications for status change
            if status_changed and new_status:
                property_owner_name = (
                    property_obj.property_owner_name_attom or 
                    property_obj.property_owner_name_re_api or 
                    'Unknown Owner'
                )
                # Refresh to get updated status for display
                property_obj.refresh_from_db()
                status_display = property_obj.get_status_display()  # type: ignore[attr-defined]
                created_by = _get_user_from_request(request)
                assigned_users = property_obj.assigned_to.all()
                
                for assigned_user in assigned_users:
                    # Don't notify the user who made the change
                    assigned_user_id = getattr(assigned_user, 'id', None)
                    created_by_id = getattr(created_by, 'id', None) if created_by else None
                    if created_by_id and assigned_user_id and assigned_user_id != created_by_id:
                        create_notification(
                            user=assigned_user,
                            notification_type='status_changed',
                            title='Property Status Changed',
                            message=f'Property status changed to "{status_display}" for property: {property_owner_name}',
                            property_obj=property_obj,
                            created_by=created_by
                        )
            
            # Log assigned_to change separately
            new_assigned_to_ids = list(property_obj.assigned_to.values_list('id', flat=True))
            if set(old_assigned_to_ids) != set(new_assigned_to_ids):
                old_users = User.objects.filter(id__in=old_assigned_to_ids)
                new_users = User.objects.filter(id__in=new_assigned_to_ids)
                old_value = ', '.join([u.email for u in old_users]) if old_users.exists() else None
                new_value = ', '.join([u.email for u in new_users]) if new_users.exists() else None
                
                changed_by = _get_user_from_request(request)
                log_property_change(
                    property_obj=property_obj,
                    field_name='assigned_to',
                    old_value=old_value,
                    new_value=new_value,
                    changed_by=changed_by,
                    change_source='user',
                    notes=f'Updated via property detail page'
                )
                
                # Create notifications for newly assigned users
                property_owner_name = (
                    property_obj.property_owner_name_attom or 
                    property_obj.property_owner_name_re_api or 
                    'Unknown Owner'
                )
                created_by = _get_user_from_request(request)
                for new_user in new_users:
                    new_user_id = getattr(new_user, 'id', None)
                    if new_user_id and new_user_id not in old_assigned_to_ids and new_user != request.user:
                        create_notification(
                            user=new_user,
                            notification_type='property_assigned',
                            title='New Property Assigned',
                            message=f'You have been assigned to property: {property_owner_name}',
                            property_obj=property_obj,
                            created_by=created_by
                        )
            
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_property_detail(request: Request, property_id: int) -> Response:
    """Delete a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        property_address = property_obj.property_address or 'Unknown Address'
        
        # Perform the deletion
        property_obj.delete()
        
        return Response({
            'success': True,
            'message': f'Property {property_address} has been deleted'
        })
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def archive_property_detail(request: Request, property_id: int) -> Response:
    """Archive a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        old_archived = property_obj.archived
        property_obj.archived = True
        property_obj.save()
        
        # Log archive change
        if old_archived != property_obj.archived:
            log_property_change(
                property_obj=property_obj,
                field_name='archived',
                old_value=str(old_archived),
                new_value=str(True),
                changed_by=_get_user_from_request(request),
                change_source='user',
                notes='Property archived'
            )
        
        return Response({'status': 'property archived'})
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def property_notes_list_create(request: Request, property_id: int) -> Response:
    """List all notes for a property or create a new note"""
    try:
        property_obj = Property.objects.get(id=property_id)
        
        if request.method == 'GET':
            # Use selector to get notes with optimized query
            notes = get_property_notes(property_obj)
            serializer = PropertyNoteSerializer(notes, many=True, context={'request': request})
            return Response({'results': serializer.data})
        
        elif request.method == 'POST':
            content = request.data.get('content', '')
            if content:
                content = content.strip()
            image = request.FILES.get('image', None)
            files = request.FILES.getlist('files')

            # Allow notes with either content, image, or files (or any combination)
            if not content and not image and not files:
                return Response({
                    'error': 'Note content or attachment is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Use service to create note
            created_by_user = _get_user_from_request(request)
            if not created_by_user:
                return Response({'error': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
            note = note_create(
                property_obj=property_obj,
                content=content or '',
                image=image,
                files=files or None,
                created_by=created_by_user,
                request=request
            )
            
            serializer = PropertyNoteSerializer(note, context={'request': request})
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        else:
            return Response({'error': 'Method not allowed'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)
            
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def property_note_detail(request: Request, property_id: int, note_id: int) -> Response:
    """Update or delete a specific note"""
    try:
        property_obj = Property.objects.get(id=property_id)
        note = PropertyNote.objects.get(id=note_id, property=property_obj)
        
        if request.method == 'PUT':
            # Check if note can be edited (within 15 minutes and same user)
            if not note.can_be_edited_by(request.user):
                return Response({
                    'error': 'Note can only be edited within 15 minutes of creation by the original author'
                }, status=status.HTTP_403_FORBIDDEN)
            
            content = request.data.get('content', '')
            if content:
                content = content.strip()
            image = request.FILES.get('image', None)
            files = request.FILES.getlist('files')
            remove_attachments_raw = request.data.getlist('remove_attachments')
            remove_attachment_ids = []
            for val in remove_attachments_raw:
                try:
                    remove_attachment_ids.append(int(val))
                except (ValueError, TypeError):
                    pass

            # Check if note will still have content or attachments after update
            has_existing_attachments = note.attachments.exclude(
                id__in=remove_attachment_ids
            ).exists() if remove_attachment_ids else note.attachments.exists()
            if not content and not image and not files and not note.image and not has_existing_attachments:
                return Response({
                    'error': 'Note content or attachment is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Use service to update note
            updated_by_user = _get_user_from_request(request)
            if not updated_by_user:
                return Response({'error': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
            note = note_update(
                note=note,
                content=content or '',
                image=image,
                files=files or None,
                remove_attachment_ids=remove_attachment_ids or None,
                updated_by=updated_by_user,
                request=request
            )
            
            serializer = PropertyNoteSerializer(note, context={'request': request})
            return Response(serializer.data)
        
        elif request.method == 'DELETE':
            # Check if note can be deleted (within 15 minutes and same user)
            if not note.can_be_deleted_by(request.user):
                return Response({
                    'error': 'Note can only be deleted within 15 minutes of creation by the original author'
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Use service to delete note
            deleted_by_user = _get_user_from_request(request)
            if not deleted_by_user:
                return Response({'error': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
            note_delete(
                note=note,
                deleted_by=deleted_by_user
            )
            
            return Response({
                'success': True,
                'message': 'Note deleted successfully'
            })
        else:
            return Response({'error': 'Method not allowed'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)
            
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)
    except PropertyNote.DoesNotExist:
        return Response({
            'error': 'Note not found'
        }, status=status.HTTP_404_NOT_FOUND)
