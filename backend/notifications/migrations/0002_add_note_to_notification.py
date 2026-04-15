# Generated migration to add note field to Notification model

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('notifications', '0001_initial'),
        ('property_details', '0004_create_propertychangelog_table'),
    ]

    operations = [
        migrations.AddField(
            model_name='notification',
            name='note',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='notifications',
                to='property_details.propertynote'
            ),
        ),
        migrations.AlterField(
            model_name='notification',
            name='notification_type',
            field=models.CharField(
                choices=[
                    ('property_assigned', 'Property Assigned'),
                    ('status_changed', 'Status Changed'),
                    ('note_added', 'Note Added'),
                    ('note_mention', 'Note Mention'),
                    ('system', 'System')
                ],
                default='system',
                max_length=30
            ),
        ),
    ]
