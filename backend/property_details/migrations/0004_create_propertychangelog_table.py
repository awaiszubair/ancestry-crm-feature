# Generated migration to create PropertyChangeLog table
# This migration runs after properties.0014 which deleted the table

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('properties', '0014_remove_propertychangelog_changed_by_and_more'),
        ('property_details', '0003_alter_propertynote_content'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # State-only: table already exists from properties app, not dropped by properties.0014
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.CreateModel(
                    name='PropertyChangeLog',
                    fields=[
                        ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                        ('field_name', models.CharField(max_length=100)),
                        ('old_value', models.TextField(blank=True, null=True)),
                        ('new_value', models.TextField(blank=True, null=True)),
                        ('change_source', models.CharField(choices=[('user', 'User'), ('attom_api', 'ATTOM API'), ('reapi', 'RE API'), ('doxpop_api', 'Doxpop API'), ('enformion_api', 'Enformion API'), ('heirs_scraper', 'Heirs Scraper'), ('csv_upload', 'CSV Upload'), ('system', 'System')], default='user', max_length=20)),
                        ('notes', models.TextField(blank=True, null=True)),
                        ('created_at', models.DateTimeField(auto_now_add=True)),
                        ('changed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='property_changes', to=settings.AUTH_USER_MODEL)),
                        ('property', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='change_logs', to='properties.property')),
                    ],
                    options={
                        'db_table': 'properties_propertychangelog',
                        'ordering': ['-created_at'],
                        'verbose_name_plural': 'Property Change Logs',
                    },
                ),
            ],
            database_operations=[],
        ),
    ]

