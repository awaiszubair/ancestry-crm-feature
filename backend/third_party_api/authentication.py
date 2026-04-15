"""
Custom authentication for third-party API using API keys.
"""
from rest_framework import authentication
from rest_framework.exceptions import AuthenticationFailed
from django.utils import timezone
from typing import Optional, Tuple, Any
from .models import APIKey


class APIKeyAuthentication(authentication.BaseAuthentication):
    """
    Custom authentication class for API key-based authentication.
    Expects API key in the 'Authorization' header as 'Bearer <key>' or 'Token <key>'
    """
    
    def authenticate(self, request: Any) -> Optional[Tuple[APIKey, None]]:
        """
        Authenticate the request using API key from Authorization header.
        Returns (api_key_instance, None) if valid, None if no auth provided, or raises AuthenticationFailed.
        """
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        
        if not auth_header:
            return None
        
        # Support both 'Bearer <key>' and 'Token <key>' formats
        parts = auth_header.split()
        if len(parts) != 2:
            return None
        
        auth_type, key = parts
        if auth_type.lower() not in ('bearer', 'token'):
            return None
        
        try:
            api_key = APIKey.objects.get(key=key, is_active=True)
        except APIKey.DoesNotExist:
            raise AuthenticationFailed('Invalid API key')
        
        # Check if key has expired
        if api_key.expires_at and api_key.expires_at < timezone.now():
            raise AuthenticationFailed('API key has expired')
        
        # Update last used timestamp
        api_key.last_used_at = timezone.now()
        api_key.save(update_fields=['last_used_at'])
        
        # Return (user, None) - we use None for user since API keys don't map to Django users
        return (api_key, None)


