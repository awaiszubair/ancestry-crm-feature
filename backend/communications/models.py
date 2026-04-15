"""
Communication models for tracking SMS and Call communications with heirs.
"""
from django.db import models
from django.contrib.auth.models import User
from properties.models import Property
from heirs.models import Heir
from typing import Optional
from datetime import datetime


class Communication(models.Model):
    """Track all SMS and Call communications with heirs"""
    COMMUNICATION_TYPE_CHOICES = [
        ('sms', 'SMS'),
        ('call', 'Call'),
        ('ai_voice', 'AI Voicemail'),
    ]
    
    DIRECTION_CHOICES = [
        ('outbound', 'Outbound'),
        ('inbound', 'Inbound'),
    ]
    
    STATUS_CHOICES = [
        # SMS statuses
        ('queued', 'Queued'),
        ('sending', 'Sending'),
        ('sent', 'Sent'),
        ('delivered', 'Delivered'),
        ('failed', 'Failed'),
        ('undelivered', 'Undelivered'),
        # Call statuses
        ('initiated', 'Initiated'),
        ('ringing', 'Ringing'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('busy', 'Busy'),
        ('no_answer', 'No Answer'),
        ('canceled', 'Canceled'),
    ]
    
    OUTCOME_CHOICES = [
        ('pending', 'Pending'),
        ('successful', 'Delivered'),
        ('no_response', 'No Response'),
        ('interested', 'Interested'),
        ('not_interested', 'Not Interested'),
        ('callback_requested', 'Callback Requested'),
        ('wrong_number', 'Wrong Number'),
        ('voicemail', 'Left Voicemail'),
        ('do_not_contact', 'Do Not Contact'),
    ]
    
    # Core fields
    property: Optional[Property] = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='communications', null=True, blank=True)  # type: ignore[assignment]
    heir: Optional[Heir] = models.ForeignKey(Heir, on_delete=models.CASCADE, related_name='communications', null=True, blank=True)  # type: ignore[assignment]
    communication_type: str = models.CharField(max_length=10, choices=COMMUNICATION_TYPE_CHOICES)  # type: ignore[assignment]
    direction: str = models.CharField(max_length=10, choices=DIRECTION_CHOICES, default='outbound')  # type: ignore[assignment]
    
    # Phone numbers
    from_number: str = models.CharField(max_length=20)  # type: ignore[assignment]
    to_number: str = models.CharField(max_length=20)  # type: ignore[assignment]
    
    # Content
    message: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]  # For SMS
    call_duration: Optional[int] = models.IntegerField(null=True, blank=True)  # type: ignore[assignment]  # In seconds
    recording_url: Optional[str] = models.URLField(null=True, blank=True)  # type: ignore[assignment]  # Twilio recording URL
    
    # Status tracking
    status: str = models.CharField(max_length=20, choices=STATUS_CHOICES, default='queued')  # type: ignore[assignment]
    outcome: str = models.CharField(max_length=20, choices=OUTCOME_CHOICES, default='pending')  # type: ignore[assignment]
    outcome_notes: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]
    
    # Provider references (supports both Twilio and CloudTalk)
    PROVIDER_CHOICES = [
        ('twilio', 'Twilio'),
        ('cloudtalk', 'CloudTalk'),
        ('dropcowboy', 'Drop Cowboy'),
    ]
    provider: Optional[str] = models.CharField(max_length=20, choices=PROVIDER_CHOICES, null=True, blank=True)  # type: ignore[assignment]  # Which provider was used
    provider_sid: Optional[str] = models.CharField(max_length=50, null=True, blank=True)  # type: ignore[assignment]  # Provider-specific message/call SID
    twilio_sid: Optional[str] = models.CharField(max_length=50, null=True, blank=True)  # type: ignore[assignment]  # Legacy field (deprecated, use provider_sid)
    
    # User tracking
    initiated_by: Optional[User] = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='communications')  # type: ignore[assignment]
    
    # Timestamps
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Communications'
    
    def __str__(self) -> str:
        heir_name = self.heir.name if self.heir else 'Unknown'
        return f"{self.communication_type.upper()} to {heir_name} - {self.status} - {self.created_at}"
