# Generated migration to change assigned_to from ForeignKey to ManyToManyField

from django.db import migrations, models
from django.conf import settings


def copy_assigned_to_to_temp(apps, schema_editor):
    """Copy existing assigned_to.id to temporary field before removing ForeignKey"""
    # Use raw SQL to copy the foreign key ID to the temp field
    # This is needed because we can't access the old field after it's removed
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("""
            UPDATE properties_property 
            SET _old_assigned_to_id = assigned_to_id 
            WHERE assigned_to_id IS NOT NULL
        """)


def migrate_assigned_to_data_forward(apps, schema_editor):
    """Migrate existing single assigned_to to ManyToManyField"""
    Property = apps.get_model('properties', 'Property')
    User = apps.get_model(settings.AUTH_USER_MODEL)
    
    # For each property, check if it has an old assigned_to and migrate it
    for property_obj in Property.objects.all():
        old_assigned_to_id = getattr(property_obj, '_old_assigned_to_id', None)
        if old_assigned_to_id:
            try:
                old_user = User.objects.get(id=old_assigned_to_id)
                property_obj.assigned_to.add(old_user)
            except User.DoesNotExist:
                pass


def migrate_assigned_to_data_reverse(apps, schema_editor):
    """Reverse migration - not fully reversible"""
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('properties', '0015_add_re_api_foreclosure_fields'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # Step 1: Add temporary field to store old assigned_to ID
        migrations.AddField(
            model_name='property',
            name='_old_assigned_to_id',
            field=models.IntegerField(null=True, blank=True),
        ),
        
        # Step 2: Copy existing assigned_to.id to temporary field
        migrations.RunPython(
            copy_assigned_to_to_temp,
            lambda apps, schema_editor: None,
        ),
        
        # Step 3: Remove old ForeignKey field
        migrations.RemoveField(
            model_name='property',
            name='assigned_to',
        ),
        
        # Step 4: Add new ManyToManyField
        migrations.AddField(
            model_name='property',
            name='assigned_to',
            field=models.ManyToManyField(
                blank=True,
                related_name='assigned_properties',
                to=settings.AUTH_USER_MODEL
            ),
        ),
        
        # Step 5: Migrate data from temporary field to ManyToManyField
        migrations.RunPython(
            migrate_assigned_to_data_forward,
            migrate_assigned_to_data_reverse,
        ),
        
        # Step 6: Remove temporary field
        migrations.RemoveField(
            model_name='property',
            name='_old_assigned_to_id',
        ),
    ]
