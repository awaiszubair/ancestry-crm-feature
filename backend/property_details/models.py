from django.db import models
from django.contrib.auth.models import User
from properties.models import Property
from typing import Any, Optional
from datetime import datetime


class PropertyNote(models.Model):
    """Individual notes for properties with time-limited editing"""
    property: Property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='property_notes')  # type: ignore[assignment]
    content: Optional[str] = models.TextField(blank=True, null=True)  # type: ignore[assignment]  # Optional for image-only notes
    image: Optional[Any] = models.ImageField(upload_to='property_notes/', null=True, blank=True)
    created_by: Optional[User] = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='property_notes')  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        db_table = 'properties_propertynote'  # Use existing table from properties app
        ordering = ['-created_at']
        verbose_name_plural = 'Property Notes'
    
    def __str__(self) -> str:
        return f"{self.property.property_address} - Note by {self.created_by.email if self.created_by else 'Unknown'} - {self.created_at}"
    
    def can_be_edited_by(self, user: Optional[Any]) -> bool:
        """Check if note can be edited by user (within 15 minutes and same user)"""
        if not user or self.created_by != user:
            return False
        from django.utils import timezone
        from datetime import timedelta
        time_diff = timezone.now() - self.created_at
        return bool(time_diff <= timedelta(minutes=15))
    
    def can_be_deleted_by(self, user: Optional[Any]) -> bool:
        """Check if note can be deleted by user (within 15 minutes and same user)"""
        if not user or self.created_by != user:
            return False
        from django.utils import timezone
        from datetime import timedelta
        time_diff = timezone.now() - self.created_at
        return bool(time_diff <= timedelta(minutes=15))


class NoteAttachment(models.Model):
    """File attachment for a property note (supports images, PDFs, documents, etc.)"""
    note = models.ForeignKey(PropertyNote, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='note_attachments/')
    file_name = models.CharField(max_length=255)
    file_size = models.IntegerField()  # bytes
    file_type = models.CharField(max_length=100)  # MIME type
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]

    class Meta:
        ordering = ['created_at']

    def __str__(self) -> str:
        return f"{self.file_name} ({self.file_type})"


class PropertyChangeLog(models.Model):
    """Track all changes made to properties"""
    CHANGE_SOURCE_CHOICES = [
        ('user', 'User'),
        ('attom_api', 'Pre-Data API'),
        ('reapi', 'RE API'),
        ('doxpop_api', 'Court Records API'),
        ('enformion_api', 'Skip Trace API'),
        ('heirs_scraper', 'Heirs Scraper'),
        ('csv_upload', 'CSV Upload'),
        ('system', 'System'),
    ]
    
    property: Property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='change_logs')  # type: ignore[assignment]
    field_name: str = models.CharField(max_length=100)  # type: ignore[assignment]
    old_value: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]
    new_value: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]
    changed_by: Optional[User] = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='property_changes')  # type: ignore[assignment]
    change_source: str = models.CharField(max_length=255, choices=CHANGE_SOURCE_CHOICES, default='user')  # type: ignore[assignment]
    notes: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    
    class Meta:
        db_table = 'properties_propertychangelog'  # Use existing table from properties app
        ordering = ['-created_at']
        verbose_name_plural = 'Property Change Logs'
        indexes = [
            # Composite index for enrich_status queries: property + field_name + change_source + created_at
            # This covers: WHERE property=X AND field_name='api_call' AND change_source IN (...) ORDER BY created_at DESC
            models.Index(fields=['property', 'field_name', 'change_source', 'created_at'], name='changelog_prop_fld_src_crt_idx'),
            # Index for property lookups (foreign key should have this, but explicit is better)
            models.Index(fields=['property'], name='changelog_property_idx'),
            # Index for field_name filtering
            models.Index(fields=['field_name'], name='changelog_field_name_idx'),
            # Index for ordering by created_at
            models.Index(fields=['created_at'], name='changelog_created_at_idx'),
        ]
    
    def __str__(self) -> str:
        return f"{self.property.property_address} - {self.field_name} - {self.created_at}"
