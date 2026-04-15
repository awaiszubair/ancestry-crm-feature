# Generated migration - models moved from properties app
# Tables already exist, this migration only updates Django's state

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('properties', '0013_delete_apiconfiguration_and_more'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # Table already exists - only update Django's state
        # Note: PropertyChangeLog is handled by migration 0004 instead
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.CreateModel(
                    name='PropertyNote',
                    fields=[
                        ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                        ('content', models.TextField()),
                        ('created_at', models.DateTimeField(auto_now_add=True)),
                        ('updated_at', models.DateTimeField(auto_now=True)),
                        ('created_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='property_notes', to=settings.AUTH_USER_MODEL)),
                        ('property', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='property_notes', to='properties.property')),
                    ],
                    options={
                        'db_table': 'properties_propertynote',
                        'ordering': ['-created_at'],
                        'verbose_name_plural': 'Property Notes',
                    },
                ),
            ],
            database_operations=[],  # No database changes - table already exists
        ),
    ]
