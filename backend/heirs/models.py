from django.db import models
from django.contrib.auth.models import User
from properties.models import Property
from typing import Optional
from datetime import datetime
from decimal import Decimal


class Heir(models.Model):
    """Store heir information for properties"""
    RELATIONSHIP_CHOICES = [
        ('wife', 'Wife'),
        ('husband', 'Husband'),
        ('child', 'Child'),
        ('spouse', 'Spouse'),
        ('parent', 'Parent'),
        ('sibling', 'Sibling'),
        ('other', 'Other'),
    ]
    
    CONTACT_STATUS_CHOICES = [
        ('', ''),
        ('attempted', 'Attempted'),
        ('contact_made', 'Contact Made'),
        ('do_not_call', 'Do Not Call'),
    ]
    
    property: Property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='heirs')  # type: ignore[assignment]
    name: str = models.CharField(max_length=255)  # type: ignore[assignment]
    relationship: Optional[str] = models.CharField(max_length=50, choices=RELATIONSHIP_CHOICES, null=True, blank=True)  # type: ignore[assignment]
    relationship_label: Optional[str] = models.CharField(max_length=100, null=True, blank=True)  # type: ignore[assignment]  # e.g., "Child 1", "Wife"
    age: Optional[int] = models.IntegerField(null=True, blank=True)  # type: ignore[assignment]
    states: Optional[str] = models.CharField(max_length=100, null=True, blank=True)  # type: ignore[assignment]  # e.g., "IN, MI"
    address: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]
    phone: Optional[str] = models.CharField(max_length=50, null=True, blank=True)  # type: ignore[assignment]
    notes: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]
    percentage: Optional[Decimal] = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)  # type: ignore[assignment]  # e.g., 0.3333 for 33.33%
    is_deceased: bool = models.BooleanField(default=False)  # type: ignore[assignment]
    next_responsible_person: Optional['Heir'] = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='inherited_from')  # type: ignore[assignment]
    contact_status: str = models.CharField(max_length=20, choices=CONTACT_STATUS_CHOICES, default='')  # type: ignore[assignment]
    last_contacted_at: Optional[datetime] = models.DateTimeField(null=True, blank=True)  # type: ignore[assignment]
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        db_table = 'properties_heir'  # Use existing table from properties app
        ordering = ['relationship_label', 'name']
        verbose_name_plural = 'Heirs'
    
    def __str__(self) -> str:
        return f"{self.name} - {self.property.property_address or 'Unknown Property'}"
    
    def get_valid_phone_numbers(self) -> list[str]:
        """Get all phone numbers that are not marked as bad"""
        return [
            phone.phone for phone in self.phone_numbers.filter(is_bad=False)  # type: ignore[attr-defined]
            if phone.phone
        ]


class HeirPhoneNumber(models.Model):
    """Store multiple phone numbers per heir with ability to mark as bad"""
    heir: Heir = models.ForeignKey(Heir, on_delete=models.CASCADE, related_name='phone_numbers')  # type: ignore[assignment]
    phone: str = models.CharField(max_length=50)  # type: ignore[assignment]
    is_bad: bool = models.BooleanField(default=False)  # type: ignore[assignment]
    notes: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]  # Optional notes about this number
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        db_table = 'heirs_heirphonenumber'
        ordering = ['-is_bad', 'created_at']
        verbose_name_plural = 'Heir Phone Numbers'
        unique_together = [['heir', 'phone']]  # Prevent duplicate phone numbers for same heir
    
    def __str__(self) -> str:
        status = " (BAD)" if self.is_bad else ""
        return f"{self.heir.name} - {self.phone}{status}"


class HeirEmail(models.Model):
    """Store multiple email addresses per heir with ability to mark as bad"""
    heir: Heir = models.ForeignKey(Heir, on_delete=models.CASCADE, related_name='emails')  # type: ignore[assignment]
    email: str = models.EmailField(max_length=255)  # type: ignore[assignment]
    is_bad: bool = models.BooleanField(default=False)  # type: ignore[assignment]
    notes: Optional[str] = models.TextField(null=True, blank=True)  # type: ignore[assignment]  # Optional notes about this email
    created_at: datetime = models.DateTimeField(auto_now_add=True)  # type: ignore[assignment]
    updated_at: datetime = models.DateTimeField(auto_now=True)  # type: ignore[assignment]
    
    class Meta:
        db_table = 'heirs_heiremail'
        ordering = ['-is_bad', 'created_at']
        verbose_name_plural = 'Heir Emails'
        unique_together = [['heir', 'email']]  # Prevent duplicate email addresses for same heir
    
    def __str__(self) -> str:
        status = " (BAD)" if self.is_bad else ""
        return f"{self.heir.name} - {self.email}{status}"
