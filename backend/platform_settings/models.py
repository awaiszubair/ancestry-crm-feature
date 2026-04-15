"""
Platform settings models for API configurations.
"""
from django.db import models
from typing import Optional
from datetime import datetime


class ApiConfiguration(models.Model):
    """Store API credentials for external services"""
    # ATTOM Data API
    attom_test_key: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    attom_production_key: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    
    # ReAPI (Real Estate API)
    reapi_x_api_key: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    
    # Doxpop API
    doxpop_username: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    doxpop_password: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    
    # Enformion API
    enformion_username: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    enformion_password: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    
    # Communication Provider Selection
    COMMUNICATION_PROVIDER_CHOICES = [
        ('twilio', 'Twilio'),
        ('cloudtalk', 'CloudTalk'),
    ]
    communication_provider: str = models.CharField(
        max_length=20,
        choices=COMMUNICATION_PROVIDER_CHOICES,
        default='twilio',
        help_text="Select the communication provider for SMS and calls"
    )  # type: ignore[assignment]
    
    # Twilio API
    twilio_account_sid: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    twilio_auth_token: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    twilio_phone_number: Optional[str] = models.CharField(max_length=20, null=True, blank=True)  # type: ignore[assignment]  # Your Twilio phone number
    
    # CloudTalk API
    cloudtalk_api_id: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    cloudtalk_api_key: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    cloudtalk_phone_number: Optional[str] = models.CharField(max_length=20, null=True, blank=True)  # type: ignore[assignment]  # Your CloudTalk phone number (optional)
    
    # AI APIs for AI-powered messaging
    openai_api_key: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    anthropic_api_key: Optional[str] = models.CharField(max_length=255, null=True, blank=True)  # type: ignore[assignment]
    ai_provider: str = models.CharField(max_length=20, default='anthropic', choices=[('openai', 'OpenAI'), ('anthropic', 'Anthropic')])  # type: ignore[assignment]
    ai_auto_response_enabled: bool = models.BooleanField(
        default=False,
        help_text="Enable automatic AI-powered responses to inbound SMS messages"
    )  # type: ignore[assignment]
    
    # Timestamps
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        verbose_name_plural = 'API Configurations'
    
    def __str__(self) -> str:
        return f"API Configuration - Updated: {self.updated_at}"
