"""
Helper functions to send WebSocket messages for notifications.
"""
from channels.layers import get_channel_layer  # type: ignore[import-untyped]
from asgiref.sync import async_to_sync
from typing import Optional
from django.contrib.auth.models import User


def send_notification_count_update(user: User) -> None:
    """
    Send WebSocket message to update notification count for a user.
    
    Args:
        user: User to send update to
    """
    channel_layer = get_channel_layer()
    if channel_layer:
        user_group = f"notifications_{user.id}"
        unread_count = user.notifications.filter(is_read=False).count()
        
        async_to_sync(channel_layer.group_send)(
            user_group,
            {
                "type": "notification_count_update",
                "unread_count": unread_count
            }
        )
