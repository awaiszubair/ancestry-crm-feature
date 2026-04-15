from django.contrib import admin
from .models import PropertyNote, PropertyChangeLog


@admin.register(PropertyNote)
class PropertyNoteAdmin(admin.ModelAdmin):
    list_display = ['id', 'property', 'created_by', 'created_at']
    list_filter = ['created_at']
    search_fields = ['content', 'property__property_address']


@admin.register(PropertyChangeLog)
class PropertyChangeLogAdmin(admin.ModelAdmin):
    list_display = ['id', 'property', 'field_name', 'change_source', 'changed_by', 'created_at']
    list_filter = ['change_source', 'created_at']
    search_fields = ['property__property_address', 'field_name', 'notes']
