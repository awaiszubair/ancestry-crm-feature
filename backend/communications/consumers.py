"""
WebSocket consumers for communications app.
"""
from channels.generic.websocket import AsyncWebsocketConsumer  # type: ignore[import-untyped]
from channels.db import database_sync_to_async  # type: ignore[import-untyped]
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from typing import Optional, Dict, Any
import json
import logging

from .models import Communication

logger = logging.getLogger(__name__)


@database_sync_to_async
def get_user(user_id: int) -> Optional[User]:
    """Get user by ID"""
    try:
        return User.objects.get(id=user_id)
    except User.DoesNotExist:
        return None


@database_sync_to_async
def get_unread_sms_count(user: User, since: Optional[str] = None) -> int:
    """Get unread SMS count for user since a given timestamp"""
    from django.utils.dateparse import parse_datetime
    
    if since:
        try:
            last_viewed = parse_datetime(since)
            if last_viewed:
                cutoff_time = last_viewed
            else:
                cutoff_time = timezone.now() - timedelta(hours=24)
        except (ValueError, TypeError):
            cutoff_time = timezone.now() - timedelta(hours=24)
    else:
        # Default to last 24 hours if no timestamp provided
        cutoff_time = timezone.now() - timedelta(hours=24)
    
    return Communication.objects.filter(
        direction='inbound',
        communication_type='sms',
        created_at__gte=cutoff_time
    ).count()


class CommunicationCountConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for real-time communication (SMS) count updates"""

    async def connect(self) -> None:
        """Handle WebSocket connection"""
        # Get user from scope (set by authentication middleware)
        self.user = self.scope.get("user")
        self.since: Optional[str] = None

        # Log connection attempt for debugging
        logger.info(f"WebSocket connection attempt - User: {self.user}, Authenticated: {self.user.is_authenticated if self.user else False}")

        if not self.user or not self.user.is_authenticated:
            logger.warning("WebSocket connection rejected - user not authenticated")
            await self.close(code=4001)  # 4001 = Unauthorized
            return

        # Create a unique group name for this user
        self.user_group = f"communications_{self.user.id}"

        # Add user to their communication group
        await self.channel_layer.group_add(
            self.user_group,
            self.channel_name
        )

        # Also join the broadcast group so we receive broadcasts for all users
        await self.channel_layer.group_add(
            "communications_broadcast",
            self.channel_name
        )

        await self.accept()

        # Get last viewed timestamp from query string if provided
        query_string = self.scope.get("query_string", b"").decode()
        if query_string:
            params = dict(param.split("=") for param in query_string.split("&") if "=" in param)
            self.since = params.get("since")

        # Send initial count
        initial_count = await get_unread_sms_count(self.user, self.since)
        await self.send(text_data=json.dumps({
            "type": "communication_count",
            "unread_count": initial_count
        }))

        logger.info(f"WebSocket connected for user {self.user.id} - communications")
    
    async def disconnect(self, close_code: int) -> None:
        """Handle WebSocket disconnection"""
        if hasattr(self, "user_group"):
            await self.channel_layer.group_discard(
                self.user_group,
                self.channel_name
            )
        await self.channel_layer.group_discard(
            "communications_broadcast",
            self.channel_name
        )
        logger.info(f"WebSocket disconnected for user {self.user.id if self.user else 'unknown'} - communications")
    
    async def receive(self, text_data: str) -> None:
        """Handle messages received from WebSocket"""
        try:
            data = json.loads(text_data)
            message_type = data.get("type")

            if message_type == "ping":
                # Respond to ping with pong
                await self.send(text_data=json.dumps({
                    "type": "pong"
                }))
            elif message_type == "update_since":
                # Update the since timestamp and send new count
                self.since = data.get("since")
                count = await get_unread_sms_count(self.user, self.since)
                await self.send(text_data=json.dumps({
                    "type": "communication_count",
                    "unread_count": count
                }))
        except json.JSONDecodeError:
            logger.error("Invalid JSON received from WebSocket")

    async def communication_count_update(self, event: Dict[str, Any]) -> None:
        """
        Handle broadcast signal that new SMS arrived.
        Recalculate count per-user using their own 'since' timestamp
        instead of forwarding the global broadcast count.
        """
        count = await get_unread_sms_count(self.user, self.since)
        await self.send(text_data=json.dumps({
            "type": "communication_count",
            "unread_count": count
        }))
