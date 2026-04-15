"""
Serializers for users app.
"""
from rest_framework import serializers
from typing import Optional
from .models import UserProfile


class UserProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    name = serializers.SerializerMethodField()
    
    class Meta:
        model = UserProfile
        fields = ['id', 'user', 'email', 'name', 'role', 'created_at', 'updated_at']
        read_only_fields = ('id', 'user', 'created_at', 'updated_at')
    
    def get_name(self, obj: UserProfile) -> str:
        full_name = obj.user.get_full_name()
        return str(full_name) if full_name else str(obj.user.email)

