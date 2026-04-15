from rest_framework import serializers
from typing import Optional, List
from .models import PropertyNote, PropertyChangeLog, NoteAttachment


class NoteAttachmentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = NoteAttachment
        fields = ['id', 'file_url', 'file_name', 'file_size', 'file_type']

    def get_file_url(self, obj: NoteAttachment) -> Optional[str]:
        if not obj.file or not obj.file.name:
            return None
        try:
            return obj.file.url
        except (ValueError, AttributeError):
            return None


class PropertyNoteSerializer(serializers.ModelSerializer):
    created_by_email = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    attachments = NoteAttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = PropertyNote
        fields = ['id', 'property', 'content', 'image', 'image_url', 'attachments', 'created_by', 'created_by_email', 'created_by_name',
                  'created_at', 'updated_at', 'can_edit', 'can_delete']
        read_only_fields = ('id', 'property', 'created_by', 'created_at', 'updated_at', 'can_edit', 'can_delete', 'image_url', 'attachments')
    
    def get_image_url(self, obj: PropertyNote) -> Optional[str]:
        """Return the URL for the image if it exists"""
        # Check if image field has a value (Django ImageField returns empty string if no file)
        if not obj.image or not obj.image.name:
            return None
        
        try:
            # Get the image URL - Django ImageField has a .url property
            # Return relative URL so it works with Vite proxy in development
            image_url: str = obj.image.url
            return image_url
        except (ValueError, AttributeError) as e:
            # Log error but don't break the serializer
            import logging
            logger = logging.getLogger(__name__)
            logger.warning(f"Error getting image URL for note {obj.id}: {e}")  # type: ignore[attr-defined]
            return None
    
    def get_created_by_email(self, obj: PropertyNote) -> Optional[str]:
        return obj.created_by.email if obj.created_by else None
    
    def get_created_by_name(self, obj: PropertyNote) -> Optional[str]:
        if obj.created_by:
            full_name = obj.created_by.get_full_name()
            return str(full_name) if full_name else obj.created_by.email
        return None
    
    def get_can_edit(self, obj: PropertyNote) -> bool:
        request = self.context.get('request')
        if request and request.user:
            return obj.can_be_edited_by(request.user)
        return False
    
    def get_can_delete(self, obj: PropertyNote) -> bool:
        request = self.context.get('request')
        if request and request.user:
            return obj.can_be_deleted_by(request.user)
        return False


class PropertyChangeLogSerializer(serializers.ModelSerializer):
    changed_by_email = serializers.SerializerMethodField()
    changed_by_name = serializers.SerializerMethodField()
    field_display_name = serializers.SerializerMethodField()
    
    class Meta:
        model = PropertyChangeLog
        fields = ['id', 'property', 'field_name', 'field_display_name', 'old_value', 'new_value', 
                  'changed_by', 'changed_by_email', 'changed_by_name', 'change_source', 'notes', 'created_at']
        read_only_fields = ('id', 'property', 'created_at')
    
    def get_changed_by_email(self, obj: PropertyChangeLog) -> Optional[str]:
        return obj.changed_by.email if obj.changed_by else None
    
    def get_changed_by_name(self, obj: PropertyChangeLog) -> Optional[str]:
        if obj.changed_by:
            full_name = obj.changed_by.get_full_name()
            return str(full_name) if full_name else obj.changed_by.email
        return None
    
    def get_field_display_name(self, obj: PropertyChangeLog) -> str:
        # Convert field_name to a more readable format
        result = obj.field_name.replace('_', ' ').title()
        return str(result)
