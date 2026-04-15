# Generated manually for performance optimization
# Adds database indexes to improve query performance for /api/properties/ endpoint

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('properties', '0017_remove_property_active_mls_remove_property_alerts_and_more'),
    ]

    operations = [
        # Critical composite index for the most common query: archived=false with created_at ordering
        # This covers: WHERE archived=False ORDER BY created_at DESC
        # This is the primary index that will speed up the slow endpoint
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['archived', 'created_at'], name='property_archived_created_idx'),
        ),
        # Index for archived filtering alone (covers WHERE archived=False)
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['archived'], name='property_archived_idx'),
        ),
        # Index for default ordering (covers ORDER BY created_at DESC)
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['created_at'], name='property_created_at_idx'),
        ),
        # Index for status filtering (commonly used in filters)
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['status'], name='property_status_idx'),
        ),
        # Composite index for status + archived filtering
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['status', 'archived'], name='property_status_archived_idx'),
        ),
        # Index for auction date ordering/filtering
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['auction_date_attom'], name='property_auction_date_idx'),
        ),
        # Index for state filtering (commonly used)
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['property_address_state'], name='property_state_idx'),
        ),
        # Composite index for state + archived
        migrations.AddIndex(
            model_name='property',
            index=models.Index(fields=['property_address_state', 'archived'], name='property_state_archived_idx'),
        ),
    ]
