"""
Helper functions for API enrichment request handling.
"""
from typing import Optional
from rest_framework.request import Request
from django.contrib.auth.models import User


def get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None
