"""
Admin configuration for communications app.
"""
from django.contrib import admin
from .models import Communication


@admin.register(Communication)
class CommunicationAdmin(admin.ModelAdmin):
    list_display = ('id', 'communication_type', 'direction', 'to_number', 'status', 'outcome', 'created_at')
    list_filter = ('communication_type', 'direction', 'status', 'outcome', 'created_at')
    search_fields = ('to_number', 'from_number', 'message', 'twilio_sid')
    readonly_fields = ('created_at', 'updated_at')
    ordering = ('-created_at',)
