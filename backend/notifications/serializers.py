"""
Serializers for notifications app.
"""
from typing import Optional
from rest_framework import serializers
from .models import Notification, NotificationSettings


class NotificationSerializer(serializers.ModelSerializer):
    created_by_email = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    property_address = serializers.SerializerMethodField()
    property_id = serializers.SerializerMethodField()
    note_id = serializers.SerializerMethodField()
    
    class Meta:
        model = Notification
        fields = ['id', 'user', 'notification_type', 'title', 'message', 'property', 'property_id',
                  'property_address', 'note_id', 'is_read', 'created_by', 'created_by_email', 'created_by_name',
                  'created_at', 'read_at']
        read_only_fields = ('id', 'user', 'created_at', 'read_at')
    
    def get_created_by_email(self, obj: Notification) -> Optional[str]:
        return obj.created_by.email if obj.created_by else None
    
    def get_created_by_name(self, obj: Notification) -> Optional[str]:
        if obj.created_by:
            full_name = obj.created_by.get_full_name()
            return str(full_name) if full_name else obj.created_by.email
        return None
    
    def get_property_address(self, obj: Notification) -> Optional[str]:
        if obj.property:
            address = obj.property.property_address
            return str(address) if address else None
        return None
    
    def get_property_id(self, obj: Notification) -> Optional[int]:
        return obj.property.id if obj.property else None
    
    def get_note_id(self, obj: Notification) -> Optional[int]:
        return obj.note.id if obj.note else None


class NotificationSettingsSerializer(serializers.ModelSerializer):
    """Serializer for notification settings"""
    
    class Meta:
        model = NotificationSettings
        fields = [
            'id', 'user', 'property_assigned', 'status_changed', 'heir_status_changed',
            'note_added', 'note_mention', 'system', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ('id', 'user', 'created_at', 'updated_at')

