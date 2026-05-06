from django.db import models
from django.contrib.auth.models import User
from typing import Any

PROPERTY_STATUS_CHOICES = [
    ('new', 'New'),
    ('hot_lead', 'Hot Lead'),
    ('in_progress', 'In Progress'),
    ('attempted', 'Attempted'),
    ('contact_made', 'Contact Made'),
    ('under_contract', 'Under Contract'),
]

OCCUPANCY_STATUS_CHOICES = [
    ('vacant', 'Vacant'),
    ('occupied', 'Occupied'),
    ('unknown', 'Unknown'),
]

ACTIVE_OR_RECENT_MLS_CHOICES = [
    ('', '—'),
    ('y', 'Y'),
    ('n', 'N'),
]

LEAD_TYPE_CHOICES = [
    ('mf', 'MF'),
    ('mf_deceased', 'MF Deceased'),
    ('victim', 'Victim'),
    ('surplus', 'Surplus'),
    ('other', 'Other'),
]


class Property(models.Model):
    # Auction Dates
    auction_date_attom = models.DateField(null=True, blank=True)
    auction_date_re_api = models.DateField(null=True, blank=True)
    
    # Property Owner Information
    property_owner_name_attom = models.CharField(max_length=255, null=True, blank=True)
    property_owner_name_re_api = models.CharField(max_length=255, null=True, blank=True)
    
    # Property Address
    property_address = models.CharField(max_length=255, null=True, blank=True)
    property_address_city = models.CharField(max_length=100, null=True, blank=True)
    property_address_state = models.CharField(max_length=2, null=True, blank=True)
    property_address_zip = models.CharField(max_length=10, null=True, blank=True)
    county = models.CharField(max_length=100, null=True, blank=True)

    # Case Information
    case_cause_number = models.CharField(max_length=100, null=True, blank=True)
    
    # Financial Information
    value_attom = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    value_re_api = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    judgment_attom = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    estimated_other_liens = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    estimated_equity_attom = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    estimated_equity_re_api = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    
    # Status
    status = models.CharField(
        max_length=50,
        choices=PROPERTY_STATUS_CHOICES,
        default='new',
        null=True,
        blank=True
    )
    
    # Assigned Users (ManyToMany)
    assigned_to = models.ManyToManyField(User, blank=True, related_name='assigned_properties')  # type: ignore[assignment]
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    archived = models.BooleanField(default=False)
    
    # Additional fields
    notes = models.TextField(null=True, blank=True)
    obituary_link = models.URLField(null=True, blank=True)

    # Family tree (ReactFlow JSON: { nodes: [...], edges: [...] })
    family_tree = models.JSONField(default=dict, blank=True)

    # Deceased status
    is_deceased = models.BooleanField(default=False)

    # Occupancy: vacant, occupied, unknown (filterable)
    occupancy_status = models.CharField(
        max_length=20,
        choices=OCCUPANCY_STATUS_CHOICES,
        null=True,
        blank=True,
    )
    # Lender name
    lender = models.CharField(max_length=255, null=True, blank=True)
    # Active or Recent MLS listing: Y, N, or blank (default)
    active_or_recent_mls_listing = models.CharField(
        max_length=1,
        choices=[c for c in ACTIVE_OR_RECENT_MLS_CHOICES if c[0]],
        null=True,
        blank=True,
    )
    # Lead type: Alive, Deceased, Victim, Surplus
    lead_type = models.CharField(
        max_length=20,
        choices=LEAD_TYPE_CHOICES,
        null=True,
        blank=True,
    )
    
    class Meta:
        verbose_name_plural = "Properties"
        ordering = ['-created_at']
        indexes = [
            # Critical composite index for the most common query: archived=false with created_at ordering
            # This covers: WHERE archived=False ORDER BY created_at DESC
            models.Index(fields=['archived', 'created_at'], name='property_archived_created_idx'),
            # Index for archived filtering alone (covers WHERE archived=False)
            models.Index(fields=['archived'], name='property_archived_idx'),
            # Index for default ordering (covers ORDER BY created_at DESC)
            models.Index(fields=['created_at'], name='property_created_at_idx'),
            # Index for status filtering (commonly used)
            models.Index(fields=['status'], name='property_status_idx'),
            # Composite index for status + archived filtering
            models.Index(fields=['status', 'archived'], name='property_status_archived_idx'),
            # Index for auction date ordering/filtering
            models.Index(fields=['auction_date_attom'], name='property_auction_date_idx'),
            # Index for state filtering (commonly used)
            models.Index(fields=['property_address_state'], name='property_state_idx'),
            # Composite index for state + archived
            models.Index(fields=['property_address_state', 'archived'], name='property_state_archived_idx'),
            # Index for occupancy_status filtering
            models.Index(fields=['occupancy_status'], name='property_occupancy_status_idx'),
        ]
    
    def __str__(self) -> str:
        return self.property_address or f"Property {self.id}"


class FilterPreset(models.Model):
    """Model to store saved filter presets for properties"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='filter_presets')
    name = models.CharField(max_length=255)
    filters = models.JSONField(default=dict)  # Stores the filter state
    show_archived = models.BooleanField(default=False)
    global_search = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = [['user', 'name']]
        ordering = ['-updated_at']
    
    def __str__(self) -> str:
        return f"{self.user.username} - {self.name}"
