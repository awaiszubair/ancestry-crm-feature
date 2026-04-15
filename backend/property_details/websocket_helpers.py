"""
Helper functions to send WebSocket messages for property notes.
"""
from channels.layers import get_channel_layer  # type: ignore[import-untyped]
from asgiref.sync import async_to_sync
from typing import Dict, Any, Optional
from .models import PropertyNote
from .serializers import PropertyNoteSerializer


def serialize_note_for_websocket(note: PropertyNote, request: Optional[Any] = None) -> Dict[str, Any]:
    """
    Serialize a note for WebSocket transmission.
    
    Args:
        note: PropertyNote instance to serialize
        request: Optional request object for serializer context
        
    Returns:
        Serialized note data
    """
    import logging
    logger = logging.getLogger(__name__)
    
    try:
        # Create a minimal request-like object if request is None
        # The serializer needs request for image URLs
        if request is None:
            # Create a mock request object with minimal attributes needed
            class MockRequest:
                def __init__(self):
                    self.user = None
                    self.build_absolute_uri = lambda path: path
                    self.scheme = 'http'
                    self.get_host = lambda: 'localhost:8000'
            
            request = MockRequest()
        
        serializer = PropertyNoteSerializer(note, context={'request': request})
        return serializer.data
    except Exception as e:
        logger.error(f"Error serializing note {note.id}: {e}", exc_info=True)
        # Return a basic serialization if the full serializer fails
        attachments = []
        try:
            for att in note.attachments.all():
                attachments.append({
                    'id': att.id,
                    'file_url': att.file.url if att.file else None,
                    'file_name': att.file_name,
                    'file_size': att.file_size,
                    'file_type': att.file_type,
                })
        except Exception:
            pass
        return {
            'id': note.id,
            'property': note.property.id,
            'content': note.content,
            'created_by': note.created_by.id if note.created_by else None,
            'created_by_email': note.created_by.email if note.created_by else None,
            'created_by_name': note.created_by.get_full_name() or note.created_by.email if note.created_by else None,
            'created_at': note.created_at.isoformat() if note.created_at else None,
            'updated_at': note.updated_at.isoformat() if note.updated_at else None,
            'image_url': note.image.url if note.image else None,
            'attachments': attachments,
            'can_edit': False,
            'can_delete': False,
        }


def broadcast_note_created(note: PropertyNote, request: Optional[Any] = None) -> None:
    """
    Broadcast a new note to all users viewing the property.
    
    Args:
        note: The PropertyNote instance that was created
        request: Optional request object for serializer context
    """
    import logging
    logger = logging.getLogger(__name__)
    
    try:
        channel_layer = get_channel_layer()
        if not channel_layer:
            logger.warning("Channel layer not available for broadcasting note")
            return
        
        property_id = note.property.id
        property_group = f"property_notes_{property_id}"
        
        # Serialize the note
        try:
            note_data = serialize_note_for_websocket(note, request)
            logger.info(f"Broadcasting note {note.id} to group {property_group}")
        except Exception as e:
            logger.error(f"Error serializing note {note.id} for WebSocket: {e}", exc_info=True)
            return
        
        async_to_sync(channel_layer.group_send)(
            property_group,
            {
                "type": "note_created",
                "note": note_data
            }
        )
        logger.info(f"Successfully sent note {note.id} to group {property_group}")
    except Exception as e:
        logger.error(f"Error broadcasting note {note.id}: {e}", exc_info=True)


def broadcast_note_updated(note: PropertyNote, request: Optional[Any] = None) -> None:
    """
    Broadcast an updated note to all users viewing the property.
    
    Args:
        note: The PropertyNote instance that was updated
        request: Optional request object for serializer context
    """
    channel_layer = get_channel_layer()
    if channel_layer:
        property_id = note.property.id
        property_group = f"property_notes_{property_id}"
        
        # Serialize the note
        note_data = serialize_note_for_websocket(note, request)
        
        async_to_sync(channel_layer.group_send)(
            property_group,
            {
                "type": "note_updated",
                "note": note_data
            }
        )


def broadcast_note_deleted(property_id: int, note_id: int) -> None:
    """
    Broadcast a note deletion to all users viewing the property.
    
    Args:
        property_id: The ID of the property
        note_id: The ID of the deleted note
    """
    channel_layer = get_channel_layer()
    if channel_layer:
        property_group = f"property_notes_{property_id}"
        
        async_to_sync(channel_layer.group_send)(
            property_group,
            {
                "type": "note_deleted",
                "note_id": note_id
            }
        )
