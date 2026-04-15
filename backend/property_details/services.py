"""
Services for property_details app.
Services handle business logic for note operations.
"""
import re
from typing import Optional, Any, Union, List, Set
from django.contrib.auth.models import User
from django.core.files.uploadedfile import UploadedFile
from .models import PropertyNote, NoteAttachment
from properties.models import Property
from properties.helper.property_helper import log_property_change
from notifications.services.notification_service import create_notification
from .websocket_helpers import broadcast_note_created, broadcast_note_updated, broadcast_note_deleted


def extract_mentions(content: str) -> Set[str]:
    """
    Extract user mentions from note content.
    Mentions are in the format @username or @email
    
    Args:
        content: The note content to parse
        
    Returns:
        Set of mentioned usernames/emails (without @ symbol)
    """
    if not content:
        return set()
    
    # Match @username or @email patterns
    # Pattern matches @ followed by:
    # - For emails: word chars, dots, hyphens, then @, then domain
    # - For usernames: word chars, dots, hyphens
    # This pattern captures the full email or username after @
    mention_pattern = r'@([\w\.-]+(?:@[\w\.-]+)?)'
    matches = re.findall(mention_pattern, content)
    
    mentions = set()
    for match in matches:
        # match already contains the username or email without the @
        mentions.add(match)
    
    return mentions


def _create_attachments(note: PropertyNote, files: List[UploadedFile]) -> None:
    """Create NoteAttachment records for a list of uploaded files."""
    for f in files:
        NoteAttachment.objects.create(
            note=note,
            file=f,
            file_name=f.name,
            file_size=f.size,
            file_type=f.content_type or 'application/octet-stream',
        )


def note_create(
    property_obj: Property,
    content: str,
    created_by: Union[User, Any],
    image: Optional[UploadedFile] = None,
    files: Optional[List[UploadedFile]] = None,
    change_source: str = 'user',
    request: Optional[Any] = None
) -> PropertyNote:
    """
    Create a new note for a property.

    Args:
        property_obj: The Property instance to add the note to
        content: The note content
        created_by: The User who created the note
        image: Optional image file to attach to the note (legacy)
        files: Optional list of files to attach as NoteAttachments
        change_source: Source of the change (default: 'user')
        request: Optional request object for WebSocket serialization

    Returns:
        The created PropertyNote instance
    """
    note = PropertyNote.objects.create(
        property=property_obj,
        content=content.strip() if content and content.strip() else '',
        image=image,
        created_by=created_by
    )

    # Create attachments for uploaded files
    if files:
        _create_attachments(note, files)
    
    # Log note creation to change log
    log_property_change(
        property_obj=property_obj,
        field_name='note',
        old_value=None,
        new_value='Note added',
        changed_by=created_by,
        change_source=change_source,
        notes=f'Note created: {content[:100]}...' if content and len(content) > 100 else f'Note created: {content or "Image only"}'
    )
    
    # Parse mentions and create notifications
    if content:
        mentions = extract_mentions(content)
        if mentions:
            # Get property owner name (prefer attom, then re_api, fallback to address)
            property_owner_name = (
                property_obj.property_owner_name_attom or 
                property_obj.property_owner_name_re_api or 
                property_obj.property_address or 
                'Unknown Property'
            )
            created_by_name = created_by.get_full_name() or created_by.email if created_by else 'Unknown User'
            
            for mention in mentions:
                # Try to find user by email or username
                try:
                    # First try by email
                    mentioned_user = User.objects.get(email=mention)
                except User.DoesNotExist:
                    try:
                        # Then try by username
                        mentioned_user = User.objects.get(username=mention)
                    except User.DoesNotExist:
                        # User not found, skip
                        continue
                
                # Don't notify the creator
                mentioned_user_id = getattr(mentioned_user, 'id', None)
                created_by_id = getattr(created_by, 'id', None)
                if mentioned_user_id and created_by_id and mentioned_user_id == created_by_id:
                    continue
                
                # Create notification for mentioned user
                create_notification(
                    user=mentioned_user,
                    notification_type='note_mention',
                    title='You were mentioned in a note',
                    message=f'{created_by_name} mentioned you in a note on property: {property_owner_name}',
                    property_obj=property_obj,
                    note=note,
                    created_by=created_by
                )
    
    # Broadcast note creation via WebSocket
    try:
        broadcast_note_created(note, request)
    except Exception as e:
        # Log error but don't fail note creation if WebSocket broadcast fails
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Failed to broadcast note creation via WebSocket: {e}", exc_info=True)
    
    return note


def note_update(
    note: PropertyNote,
    content: str,
    updated_by: Union[User, Any],
    image: Optional[UploadedFile] = None,
    files: Optional[List[UploadedFile]] = None,
    remove_attachment_ids: Optional[List[int]] = None,
    change_source: str = 'user',
    request: Optional[Any] = None
) -> PropertyNote:
    """
    Update an existing note.

    Args:
        note: The PropertyNote instance to update
        content: The new note content
        updated_by: The User who updated the note
        image: Optional image file to attach to the note (replaces existing if provided, legacy)
        files: Optional list of new files to attach as NoteAttachments
        remove_attachment_ids: Optional list of NoteAttachment IDs to remove
        change_source: Source of the change (default: 'user')
        request: Optional request object for WebSocket serialization

    Returns:
        The updated PropertyNote instance
    """
    property_obj = note.property
    old_content = note.content

    note.content = content.strip() if content and content.strip() else ''

    # Handle image update
    if image is not None:
        # Delete old image if it exists
        if note.image:
            note.image.delete(save=False)
        note.image = image

    note.save()

    # Remove specified attachments
    if remove_attachment_ids:
        attachments_to_remove = NoteAttachment.objects.filter(
            id__in=remove_attachment_ids, note=note
        )
        for attachment in attachments_to_remove:
            attachment.file.delete(save=False)
            attachment.delete()

    # Add new attachments
    if files:
        _create_attachments(note, files)
    
    # Log note update to change log
    log_property_change(
        property_obj=property_obj,
        field_name='note',
        old_value=f'Note: {old_content[:100]}...' if old_content and len(old_content) > 100 else f'Note: {old_content or "Image only"}',
        new_value=f'Note: {content[:100]}...' if content and len(content) > 100 else f'Note: {content or "Image only"}',
        changed_by=updated_by,
        change_source=change_source,
        notes='Note updated'
    )
    
    # Broadcast note update via WebSocket
    try:
        broadcast_note_updated(note, request)
    except Exception as e:
        # Log error but don't fail note update if WebSocket broadcast fails
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Failed to broadcast note update via WebSocket: {e}")
    
    return note


def note_delete(
    note: PropertyNote,
    deleted_by: User,
    change_source: str = 'user'
) -> None:
    """
    Delete a note.
    
    Args:
        note: The PropertyNote instance to delete
        deleted_by: The User who deleted the note
        change_source: Source of the change (default: 'user')
    """
    property_obj = note.property
    note_id = note.id
    content_preview = note.content[:100] if note.content and len(note.content) > 100 else (note.content or "Image only")
    
    # Log note deletion to change log before deleting
    log_property_change(
        property_obj=property_obj,
        field_name='note',
        old_value=f'Note: {content_preview}',
        new_value=None,
        changed_by=deleted_by,
        change_source=change_source,
        notes='Note deleted'
    )
    
    # Broadcast note deletion via WebSocket before deleting
    try:
        broadcast_note_deleted(property_obj.id, note_id)
    except Exception as e:
        # Log error but don't fail note deletion if WebSocket broadcast fails
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Failed to broadcast note deletion via WebSocket: {e}")
    
    note.delete()

