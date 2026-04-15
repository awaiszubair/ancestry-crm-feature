"""
Admin configuration for third-party API.
"""
from typing import Any
from django.contrib import admin
from .models import APIKey, FamilyTree, CaseRecord


@admin.register(APIKey)
class APIKeyAdmin(admin.ModelAdmin):
    """Admin interface for API keys"""
    list_display = ['name', 'client_name', 'key', 'is_active', 'created_at', 'last_used_at', 'expires_at']
    list_filter = ['is_active', 'created_at', 'expires_at']
    search_fields = ['name', 'client_name', 'key']
    readonly_fields = ['key', 'created_at', 'last_used_at']
    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'client_name', 'key')
        }),
        ('Status', {
            'fields': ('is_active', 'expires_at', 'created_by')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'last_used_at')
        }),
    )
    
    def get_readonly_fields(self, request: Any, obj: Any = None) -> tuple[str, ...]:
        """Make key readonly after creation"""
        if self.readonly_fields:
            base_readonly = tuple(self.readonly_fields)
        else:
            base_readonly = tuple()
        if obj:  # editing an existing object
            readonly_list = list(base_readonly)
            readonly_list.append('key')
            return tuple(readonly_list)
        return base_readonly


@admin.register(FamilyTree)
class FamilyTreeAdmin(admin.ModelAdmin):
    """Admin interface for family trees"""
    list_display = ['property', 'is_submitted', 'submitted_at', 'created_at', 'updated_at']
    list_filter = ['is_submitted', 'created_at', 'submitted_at']
    search_fields = ['property__property_address', 'property__case_cause_number']
    readonly_fields = ['created_at', 'updated_at', 'submitted_at']
    raw_id_fields = ['property']


@admin.register(CaseRecord)
class CaseRecordAdmin(admin.ModelAdmin):
    """Admin interface for case records"""
    list_display = ['property', 'source', 'created_at', 'updated_at']
    list_filter = ['source', 'created_at']
    search_fields = ['property__property_address', 'property__case_cause_number']
    readonly_fields = ['created_at', 'updated_at']
    raw_id_fields = ['property']
