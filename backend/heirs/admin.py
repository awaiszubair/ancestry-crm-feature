from django.contrib import admin
from .models import Heir


@admin.register(Heir)
class HeirAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'property', 'relationship', 'contact_status', 'percentage', 'is_deceased', 'created_at']
    list_filter = ['relationship', 'contact_status', 'is_deceased', 'created_at']
    search_fields = ['name', 'property__property_address', 'phone', 'address']
