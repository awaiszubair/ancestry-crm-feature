"""
Serializers for communications app.
"""
from rest_framework import serializers
from typing import Optional
from .models import Communication


class CommunicationSerializer(serializers.ModelSerializer):
    heir_name = serializers.SerializerMethodField()
    property_address = serializers.SerializerMethodField()
    initiated_by_email = serializers.SerializerMethodField()
    initiated_by_name = serializers.SerializerMethodField()
    status_display = serializers.SerializerMethodField()
    outcome_display = serializers.SerializerMethodField()
    type_display = serializers.SerializerMethodField()
    direction_display = serializers.SerializerMethodField()
    
    class Meta:
        model = Communication
        fields = ['id', 'property', 'property_address', 'heir', 'heir_name', 'communication_type', 
                  'type_display', 'direction', 'direction_display', 'from_number', 'to_number', 
                  'message', 'call_duration', 'recording_url', 'status', 'status_display', 
                  'outcome', 'outcome_display', 'outcome_notes', 'twilio_sid', 'initiated_by', 
                  'initiated_by_email', 'initiated_by_name', 'created_at', 'updated_at']
        read_only_fields = ('id', 'created_at', 'updated_at')
    
    def get_heir_name(self, obj: Communication) -> Optional[str]:
        if obj.heir:
            return str(obj.heir.name)
        return None
    
    def get_property_address(self, obj: Communication) -> Optional[str]:
        if obj.property and obj.property.property_address:
            return str(obj.property.property_address)
        return None
    
    def get_initiated_by_email(self, obj: Communication) -> Optional[str]:
        if obj.initiated_by:
            return str(obj.initiated_by.email)
        return None
    
    def get_initiated_by_name(self, obj: Communication) -> Optional[str]:
        if obj.initiated_by:
            full_name = obj.initiated_by.get_full_name()
            return str(full_name) if full_name else str(obj.initiated_by.email)
        return None
    
    def get_status_display(self, obj: Communication) -> Optional[str]:
        if obj.status:
            status_display = obj.get_status_display()  # type: ignore[attr-defined]
            return str(status_display) if status_display else None
        return None
    
    def get_outcome_display(self, obj: Communication) -> Optional[str]:
        if obj.outcome:
            outcome_display = obj.get_outcome_display()  # type: ignore[attr-defined]
            return str(outcome_display) if outcome_display else None
        return None
    
    def get_type_display(self, obj: Communication) -> Optional[str]:
        if obj.communication_type:
            type_display = obj.get_communication_type_display()  # type: ignore[attr-defined]
            return str(type_display) if type_display else None
        return None
    
    def get_direction_display(self, obj: Communication) -> Optional[str]:
        if obj.direction:
            direction_display = obj.get_direction_display()  # type: ignore[attr-defined]
            return str(direction_display) if direction_display else None
        return None

