"""
Admin configuration for users app.
"""
from django.contrib import admin
from .models import UserProfile, ActivityLog


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'action_type', 'timestamp', 'ip_address')
    list_filter = ('action_type', 'timestamp')
    search_fields = ('user__email', 'ip_address', 'user_agent')
    readonly_fields = ('user', 'action_type', 'timestamp', 'details', 'ip_address', 'user_agent')
    ordering = ('-timestamp',)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'created_at', 'updated_at')
    list_filter = ('role', 'created_at')
    search_fields = ('user__email', 'user__username')
    readonly_fields = ('created_at', 'updated_at')
