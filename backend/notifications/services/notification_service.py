"""
Service layer for notification-related business logic.
"""
from typing import Optional, Any
from django.contrib.auth.models import User
from notifications.models import Notification, NotificationSettings
from properties.models import Property
from notifications.websocket_helpers import send_notification_count_update


def get_or_create_notification_settings(user: User) -> NotificationSettings:
    """Get or create notification settings for a user"""
    settings, created = NotificationSettings.objects.get_or_create(user=user)
    return settings


def create_notification(
    user: User,
    notification_type: str,
    title: str,
    message: str,
    property_obj: Optional[Property] = None,
    note: Optional[Any] = None,
    created_by: Optional[User] = None
) -> Optional[Notification]:
    """
    Helper function to create a notification.
    Checks user's notification settings before creating.
    
    Args:
        user: User to notify
        notification_type: Type of notification
        title: Notification title
        message: Notification message
        property_obj: Related property (optional)
        note: Related note (optional)
        created_by: User who created the notification (optional)
        
    Returns:
        Created Notification object if enabled, None otherwise
    """
    # Get user's notification settings
    settings = get_or_create_notification_settings(user)
    
    # Check if this notification type is enabled
    if not settings.is_enabled(notification_type):
        return None
    
    notification = Notification.objects.create(
        user=user,
        notification_type=notification_type,
        title=title,
        message=message,
        property=property_obj,
        note=note,
        created_by=created_by
    )
    
    # Send WebSocket update
    try:
        send_notification_count_update(user)
    except Exception:
        # Don't fail notification creation if WebSocket fails
        pass
    
    return notification




