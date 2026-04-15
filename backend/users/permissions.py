"""
Shared permissions for the application.
"""
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from typing import Any
from .models import UserProfile


class IsAdminUser(BasePermission):
    """Permission class to check if user is an admin"""
    def has_permission(self, request: Request, view: Any) -> bool:
        if not request.user.is_authenticated:
            return False
        try:
            profile = getattr(request.user, 'profile', None)
            if profile is None:
                return False
            return bool(profile.role == 'admin')
        except UserProfile.DoesNotExist:
            # If profile doesn't exist, create one with member role
            # But still return False since they're not admin
            return False


