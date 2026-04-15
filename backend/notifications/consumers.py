"""
WebSocket consumers for notifications app.
"""
from channels.generic.websocket import AsyncWebsocketConsumer  # type: ignore[import-untyped]
from channels.db import database_sync_to_async  # type: ignore[import-untyped]
from django.contrib.auth.models import User
from typing import Optional, Dict, Any
import json
import logging

from .models import Notification

logger = logging.getLogger(__name__)


@database_sync_to_async
def get_user(user_id: int) -> Optional[User]:
    """Get user by ID"""
    try:
        return User.objects.get(id=user_id)
    except User.DoesNotExist:
        return None


@database_sync_to_async
def get_unread_notification_count(user: User) -> int:
    """Get unread notification count for user"""
    return Notification.objects.filter(user=user, is_read=False).count()


class NotificationCountConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for real-time notification count updates"""
    
    async def connect(self) -> None:
        """Handle WebSocket connection"""
        # Get user from scope (set by authentication middleware)
        self.user = self.scope.get("user")
        
        # Log connection attempt for debugging
        logger.info(f"WebSocket connection attempt - User: {self.user}, Authenticated: {self.user.is_authenticated if self.user else False}")
        
        if not self.user or not self.user.is_authenticated:
            logger.warning("WebSocket connection rejected - user not authenticated")
            await self.close(code=4001)  # 4001 = Unauthorized
            return
        
        # Create a unique group name for this user
        self.user_group = f"notifications_{self.user.id}"
        
        # Add user to their notification group
        await self.channel_layer.group_add(
            self.user_group,
            self.channel_name
        )
        
        await self.accept()
        
        # Send initial count
        initial_count = await get_unread_notification_count(self.user)
        await self.send(text_data=json.dumps({
            "type": "notification_count",
            "unread_count": initial_count
        }))
        
        logger.info(f"WebSocket connected for user {self.user.id} - notifications")
    
    async def disconnect(self, close_code: int) -> None:
        """Handle WebSocket disconnection"""
        if hasattr(self, "user_group"):
            await self.channel_layer.group_discard(
                self.user_group,
                self.channel_name
            )
        logger.info(f"WebSocket disconnected for user {self.user.id if self.user else 'unknown'} - notifications")
    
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
        except json.JSONDecodeError:
            logger.error("Invalid JSON received from WebSocket")
    
    async def notification_count_update(self, event: Dict[str, Any]) -> None:
        """Send notification count update to WebSocket"""
        await self.send(text_data=json.dumps({
            "type": "notification_count",
            "unread_count": event["unread_count"]
        }))
