"""
Helper functions to send WebSocket messages for communications.
"""
from channels.layers import get_channel_layer  # type: ignore[import-untyped]
from asgiref.sync import async_to_sync
from typing import Optional
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta


def send_communication_count_update(user: Optional[User] = None) -> None:
    """
    Send WebSocket message to update communication count.
    If user is provided, send only to that user. Otherwise, send to all users.
    
    Args:
        user: Optional user to send update to. If None, sends to all connected users.
    """
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
    
    # Calculate unread count (inbound SMS in last 24 hours)
    cutoff_time = timezone.now() - timedelta(hours=24)
    from .models import Communication
    unread_count = Communication.objects.filter(
        direction='inbound',
        communication_type='sms',
        created_at__gte=cutoff_time
    ).count()
    
    if user:
        # Send to specific user
        user_group = f"communications_{user.id}"
        async_to_sync(channel_layer.group_send)(
            user_group,
            {
                "type": "communication_count_update",
                "unread_count": unread_count
            }
        )
    else:
        # Send to all connected users (broadcast)
        # In a real app, you might want to track connected users
        # For now, we'll just send to a broadcast group
        # This is a simplified approach - in production you might want user-specific counts
        async_to_sync(channel_layer.group_send)(
            "communications_broadcast",
            {
                "type": "communication_count_update",
                "unread_count": unread_count
            }
        )
