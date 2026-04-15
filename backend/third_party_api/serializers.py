"""
Serializers for third-party API.
"""
from rest_framework import serializers
from heirs.models import Heir
from properties.models import Property
from .models import FamilyTree, CaseRecord


class HeirSearchSerializer(serializers.Serializer):
    """Serializer for heir search request"""
    name = serializers.CharField(required=True, help_text="Name of the person to search for")
    parents = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        allow_empty=True,
        help_text="List of parent names (optional)"
    )


class HeirRecordSerializer(serializers.ModelSerializer):
    """Serializer for heir records in search results"""
    property_id = serializers.IntegerField(source='property.id', read_only=True)
    property_address = serializers.CharField(source='property.property_address', read_only=True)
    
    class Meta:
        model = Heir
        fields = [
            'id',
            'property_id',
            'property_address',
            'name',
            'relationship',
            'relationship_label',
            'age',
            'states',
            'address',
            'phone',
            'percentage',
            'is_deceased',
            'contact_status',
        ]


class FamilyTreeSerializer(serializers.ModelSerializer):
    """Serializer for family tree data"""
    case_id = serializers.IntegerField(source='property.id', read_only=True)
    
    class Meta:
        model = FamilyTree
        fields = [
            'id',
            'case_id',
            'tree_data',
            'is_submitted',
            'submitted_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'is_submitted', 'submitted_at', 'created_at', 'updated_at']


class CaseRecordSerializer(serializers.ModelSerializer):
    """Serializer for case records"""
    case_id = serializers.IntegerField(source='property.id', read_only=True)
    
    class Meta:
        model = CaseRecord
        fields = [
            'id',
            'case_id',
            'source',
            'record_data',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


