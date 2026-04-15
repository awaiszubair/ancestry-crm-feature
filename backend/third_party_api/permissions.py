"""
Permissions for third-party API.
"""
from typing import Any
from rest_framework import permissions
from rest_framework.request import Request
from rest_framework.views import APIView


class HasValidAPIKey(permissions.BasePermission):
    """
    Permission class that checks if the request has a valid API key.
    """
    
    def has_permission(self, request: Request, view: APIView) -> bool:
        """
        Check if request has valid API key authentication.
        """
        # The APIKeyAuthentication will set request.auth to the APIKey instance
        return request.auth is not None


