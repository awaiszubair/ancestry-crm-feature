"""
Notification models.
"""
from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from typing import Optional, Any
from datetime import datetime


class Notification(models.Model):
    """Store notifications for users"""
    NOTIFICATION_TYPES = [
        ('property_assigned', 'Property Assigned'),
        ('status_changed', 'Status Changed'),
        ('heir_status_changed', 'Heir Status Changed'),
        ('note_added', 'Note Added'),
        ('note_mention', 'Note Mention'),
        ('sms_received', 'SMS Received'),
        ('system', 'System'),
    ]
    
    user: User = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')  # type: ignore[assignment]
    notification_type: str = models.CharField(max_length=30, choices=NOTIFICATION_TYPES, default='system')  # type: ignore[assignment]
    title: str = models.CharField(max_length=255)  # type: ignore[assignment]
    message: str = models.TextField()  # type: ignore[assignment]
    property: Optional[Any] = models.ForeignKey('properties.Property', on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    note: Optional[Any] = models.ForeignKey('property_details.PropertyNote', on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    is_read: bool = models.BooleanField(default=False)  # type: ignore[assignment]
    created_by: Optional[User] = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='sent_notifications')  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    read_at: Optional[datetime] = models.DateTimeField(null=True, blank=True)  # type: ignore[assignment]
    
    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Notifications'
    
    def __str__(self) -> str:
        return f"{self.user.email} - {self.title} - {self.created_at}"
    
    def mark_as_read(self) -> None:
        """Mark notification as read"""
        if not self.is_read:
            self.is_read = True
            self.read_at = timezone.now()
            self.save()


class NotificationSettings(models.Model):
    """Store user preferences for notification types"""
    user: User = models.OneToOneField(User, on_delete=models.CASCADE, related_name='notification_settings')  # type: ignore[assignment]
    
    # Notification type toggles - defaults to True (enabled)
    property_assigned: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    status_changed: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    heir_status_changed: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    note_added: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    note_mention: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    sms_received: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    system: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        verbose_name_plural = 'Notification Settings'
    
    def __str__(self) -> str:
        return f"Notification settings for {self.user.email}"
    
    def is_enabled(self, notification_type: str) -> bool:
        """Check if a specific notification type is enabled"""
        return getattr(self, notification_type, True)
