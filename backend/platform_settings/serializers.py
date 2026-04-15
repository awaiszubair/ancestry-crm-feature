"""
Serializers for platform_settings app.
"""
from rest_framework import serializers
from .models import ApiConfiguration


class ApiConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApiConfiguration
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')




