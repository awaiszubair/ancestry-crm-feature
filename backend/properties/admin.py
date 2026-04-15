from django.contrib import admin
from .models import Property, FilterPreset


@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = ('id', 'property_address', 'property_owner_name_attom', 'case_cause_number', 'archived', 'created_at')
    list_filter = ('archived', 'property_address_state', 'status')
    search_fields = ('property_address', 'property_owner_name_attom', 'case_cause_number')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(FilterPreset)
class FilterPresetAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'name', 'created_at', 'updated_at')
    list_filter = ('created_at', 'updated_at')
    search_fields = ('name', 'user__username', 'user__email')
    readonly_fields = ('created_at', 'updated_at')
