"""
Admin configuration for platform_settings app.
"""
from typing import Any
from django.contrib import admin
from django import forms
from .models import ApiConfiguration


@admin.register(ApiConfiguration)
class ApiConfigurationAdmin(admin.ModelAdmin):
    """Admin interface for API Configuration"""
    list_display = ('id', 'view_details', 'communication_provider', 'ai_provider', 'updated_at', 'created_at')
    list_display_links = ('id', 'view_details')  # Make both ID and view_details clickable
    list_filter = ('communication_provider', 'ai_provider', 'created_at', 'updated_at')
    search_fields = ('twilio_account_sid', 'cloudtalk_api_id', 'attom_test_key', 'attom_production_key')
    readonly_fields = ('created_at', 'updated_at')
    
    def view_details(self, obj: Any) -> str:
        """Create a clickable link to view/edit the configuration"""
        return "View/Edit"
    view_details.short_description = "Actions"  # type: ignore[attr-defined]
    view_details.admin_order_field = 'id'  # type: ignore[attr-defined]
    
    fieldsets = (
        ('Communication Provider', {
            'fields': ('communication_provider',),
            'description': 'Select which provider to use for SMS and calls (Twilio or CloudTalk)'
        }),
        ('Twilio Configuration', {
            'fields': ('twilio_account_sid', 'twilio_auth_token', 'twilio_phone_number'),
            'classes': ('collapse',),
        }),
        ('CloudTalk Configuration', {
            'fields': ('cloudtalk_api_id', 'cloudtalk_api_key', 'cloudtalk_phone_number'),
            'classes': ('collapse',),
        }),
        ('ATTOM Data API', {
            'fields': ('attom_test_key', 'attom_production_key'),
            'classes': ('collapse',),
        }),
        ('ReAPI (Real Estate API)', {
            'fields': ('reapi_x_api_key',),
            'classes': ('collapse',),
        }),
        ('Doxpop API', {
            'fields': ('doxpop_username', 'doxpop_password'),
            'classes': ('collapse',),
        }),
        ('Enformion API', {
            'fields': ('enformion_username', 'enformion_password'),
            'classes': ('collapse',),
        }),
        ('AI APIs', {
            'fields': ('ai_provider', 'openai_api_key', 'anthropic_api_key', 'ai_auto_response_enabled'),
            'description': 'Configure AI provider for AI-powered messaging features'
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )
    
    def get_form(self, request: Any, obj: Any = None, change: bool = False, **kwargs: Any) -> Any:
        """Customize form to show password fields for sensitive data"""
        form = super().get_form(request, obj, **kwargs)
        
        # Make password/secret fields use password input
        password_fields = [
            'twilio_auth_token',
            'cloudtalk_api_key',
            'doxpop_password',
            'enformion_password',
            'openai_api_key',
            'anthropic_api_key',
            'attom_test_key',
            'attom_production_key',
            'reapi_x_api_key',
        ]
        
        for field_name in password_fields:
            if field_name in form.base_fields:
                # Use PasswordInput with render_value=True to show existing value when editing
                form.base_fields[field_name].widget = forms.PasswordInput(render_value=True)
        
        return form
