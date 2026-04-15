"""
WebSocket consumers for property_details app.
"""
from channels.generic.websocket import AsyncWebsocketConsumer  # type: ignore[import-untyped]
from channels.db import database_sync_to_async  # type: ignore[import-untyped]
from django.contrib.auth.models import User
from typing import Optional, Dict, Any
import json
import logging

logger = logging.getLogger(__name__)


@database_sync_to_async
def get_user(user_id: int) -> Optional[User]:
    """Get user by ID"""
    try:
        return User.objects.get(id=user_id)
    except User.DoesNotExist:
        return None


class PropertyNotesConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for real-time property notes updates"""
    
    async def connect(self) -> None:
        """Handle WebSocket connection"""
        # Get user from scope (set by authentication middleware)
        self.user = self.scope.get("user")
        
        # Log connection attempt for debugging
        logger.info(f"Property notes WebSocket connection attempt - User: {self.user}, Authenticated: {self.user.is_authenticated if self.user else False}")
        
        if not self.user or not self.user.is_authenticated:
            logger.warning("Property notes WebSocket connection rejected - user not authenticated")
            await self.close(code=4001)  # 4001 = Unauthorized
            return
        
        # Get property_id from URL path
        property_id_str = self.scope.get("url_route", {}).get("kwargs", {}).get("property_id")
        
        if not property_id_str:
            logger.warning("Property notes WebSocket connection rejected - no property_id in URL")
            await self.close(code=4000)  # 4000 = Bad Request
            return
        
        try:
            property_id = int(property_id_str)
        except (ValueError, TypeError):
            logger.warning(f"Property notes WebSocket connection rejected - invalid property_id: {property_id_str}")
            await self.close(code=4000)  # 4000 = Bad Request
            return
        
        self.property_id = property_id
        # Create a unique group name for this property's notes
        self.property_group = f"property_notes_{property_id}"
        
        # Add connection to property notes group
        await self.channel_layer.group_add(
            self.property_group,
            self.channel_name
        )
        
        await self.accept()
        
        logger.info(f"Property notes WebSocket connected for user {self.user.id} - property {property_id}")
    
    async def disconnect(self, close_code: int) -> None:
        """Handle WebSocket disconnection"""
        if hasattr(self, "property_group"):
            await self.channel_layer.group_discard(
                self.property_group,
                self.channel_name
            )
        logger.info(f"Property notes WebSocket disconnected for user {self.user.id if self.user else 'unknown'} - property {getattr(self, 'property_id', 'unknown')}")
    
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
            logger.error("Invalid JSON received from Property notes WebSocket")
    
    async def note_created(self, event: Dict[str, Any]) -> None:
        """Send new note to WebSocket"""
        await self.send(text_data=json.dumps({
            "type": "note_created",
            "note": event["note"]
        }))
    
    async def note_updated(self, event: Dict[str, Any]) -> None:
        """Send updated note to WebSocket"""
        await self.send(text_data=json.dumps({
            "type": "note_updated",
            "note": event["note"]
        }))
    
    async def note_deleted(self, event: Dict[str, Any]) -> None:
        """Send note deletion notification to WebSocket"""
        await self.send(text_data=json.dumps({
            "type": "note_deleted",
            "note_id": event["note_id"]
        }))
