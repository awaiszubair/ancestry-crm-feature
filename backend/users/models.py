"""
User management models.
"""
from django.db import models
from django.contrib.auth.models import User
from typing import Optional
from datetime import datetime

ACTION_LOGIN = 'login'
ACTION_LOGOUT = 'logout'
ACTION_IDLE_LOGOUT = 'idle_logout'
ACTION_ACTION = 'action'

ACTIVITY_ACTION_CHOICES = [
    (ACTION_LOGIN, 'Login'),
    (ACTION_LOGOUT, 'Logout'),
    (ACTION_IDLE_LOGOUT, 'Idle logout'),
    (ACTION_ACTION, 'Action'),
]


class UserProfile(models.Model):
    """Extended user profile with role information"""
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('member', 'Member'),
    ]
    
    user: User = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')  # type: ignore[assignment]
    role: str = models.CharField(max_length=10, choices=ROLE_CHOICES, default='member')  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        verbose_name_plural = 'User Profiles'
    
    def __str__(self) -> str:
        return f"{self.user.email} - {self.role}"
    
    @property
    def is_admin(self) -> bool:
        return bool(self.role == 'admin')


class ActivityLog(models.Model):
    """Log of user activity for admin monitoring: login, logout, idle logout, actions."""
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='activity_logs',
        null=True,
        blank=True,
        help_text='Null for anonymous or deleted users',
    )
    action_type = models.CharField(
        max_length=20,
        choices=ACTIVITY_ACTION_CHOICES,
        db_index=True,
    )
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    details = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=500, blank=True)

    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['user', 'timestamp'], name='activity_user_ts_idx'),
            models.Index(fields=['action_type', 'timestamp'], name='activity_type_ts_idx'),
        ]

    def __str__(self) -> str:
        user_str = self.user.email if self.user else 'anonymous'
        return f"{user_str} - {self.action_type} at {self.timestamp}"
