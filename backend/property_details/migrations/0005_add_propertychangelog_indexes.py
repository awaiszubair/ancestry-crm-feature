# Generated manually for performance optimization
# Adds database indexes to improve query performance for PropertyChangeLog queries
# Used by PropertySerializer.get_enrich_status() method

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('property_details', '0004_create_propertychangelog_table'),
    ]

    operations = [
        # Composite index for enrich_status queries: property + field_name + change_source + created_at
        # This covers: WHERE property=X AND field_name='api_call' AND change_source IN (...) ORDER BY created_at DESC
        migrations.AddIndex(
            model_name='propertychangelog',
            index=models.Index(fields=['property', 'field_name', 'change_source', 'created_at'], name='changelog_prop_fld_src_crt_idx'),
        ),
        # Index for property lookups (foreign key should have this, but explicit is better)
        migrations.AddIndex(
            model_name='propertychangelog',
            index=models.Index(fields=['property'], name='changelog_property_idx'),
        ),
        # Index for field_name filtering
        migrations.AddIndex(
            model_name='propertychangelog',
            index=models.Index(fields=['field_name'], name='changelog_field_name_idx'),
        ),
        # Index for ordering by created_at
        migrations.AddIndex(
            model_name='propertychangelog',
            index=models.Index(fields=['created_at'], name='changelog_created_at_idx'),
        ),
    ]
