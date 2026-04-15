"""
Models for third-party API access.
"""
from django.db import models
from django.contrib.auth.models import User
from django.utils.crypto import get_random_string
from properties.models import Property
from heirs.models import Heir
from typing import Optional, Any, Dict
from datetime import datetime


class APIKey(models.Model):
    """API Key for third-party authentication"""
    key: str = models.CharField(max_length=64, unique=True, db_index=True)  # type: ignore[assignment]
    name: str = models.CharField(max_length=255, help_text="Name/description for this API key")  # type: ignore[assignment]
    client_name: str = models.CharField(max_length=255, help_text="Name of the client/organization")  # type: ignore[assignment]
    is_active: bool = models.BooleanField(default=True)  # type: ignore[assignment]
    created_by: Optional[User] = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_api_keys')  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    last_used_at: Optional[datetime] = models.DateTimeField(null=True, blank=True)  # type: ignore[assignment]
    expires_at: Optional[datetime] = models.DateTimeField(null=True, blank=True, help_text="Optional expiration date")  # type: ignore[assignment]
    
    class Meta:
        verbose_name = "API Key"
        verbose_name_plural = "API Keys"
        ordering = ['-created_at']
    
    def __str__(self) -> str:
        return f"{self.client_name} - {self.name} ({'Active' if self.is_active else 'Inactive'})"
    
    @staticmethod
    def generate_key() -> str:
        """Generate a secure random API key"""
        return get_random_string(64)
    
    def save(self, *args: Any, **kwargs: Any) -> None:
        """Auto-generate key if not set"""
        if not self.key:
            self.key = self.generate_key()
        super().save(*args, **kwargs)


class FamilyTree(models.Model):
    """Store family tree state for a case/property"""
    property: Property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='family_trees')  # type: ignore[assignment]
    tree_data: Dict[str, Any] = models.JSONField(help_text="Family tree structure with positions, labels, and connections")  # type: ignore[assignment]
    is_submitted: bool = models.BooleanField(default=False, help_text="Whether the tree has been submitted for audit")  # type: ignore[assignment]
    submitted_at: Optional[datetime] = models.DateTimeField(null=True, blank=True)  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        verbose_name = "Family Tree"
        verbose_name_plural = "Family Trees"
        ordering = ['-updated_at']
        # Allow multiple trees per property, but only one non-submitted at a time
    
    def __str__(self) -> str:
        return f"Family Tree for {self.property.property_address or 'Unknown Property'} - {'Submitted' if self.is_submitted else 'Draft'}"


class CaseRecord(models.Model):
    """CRM match records from Skip Trace or obituaries for a case"""
    SOURCE_CHOICES = [
        ('enformion', 'Skip Trace'),
        ('obituary', 'Obituary'),
        ('other', 'Other'),
    ]
    
    property: Property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='case_records')  # type: ignore[assignment]
    source: str = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='enformion')  # type: ignore[assignment]
    record_data: Dict[str, Any] = models.JSONField(help_text="Full record data from the source")  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        verbose_name = "Case Record"
        verbose_name_plural = "Case Records"
        ordering = ['-created_at']
    
    def __str__(self) -> str:
        return f"{self.get_source_display()} record for {self.property.property_address or 'Unknown Property'}"  # type: ignore[attr-defined]
