# Generated migration - model moved from properties app
# Create the table since it was deleted from properties app

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('properties', '0013_delete_apiconfiguration_and_more'),
        ('communications', '0001_initial'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.CreateModel(
                    name='Heir',
                    fields=[
                        ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                        ('name', models.CharField(max_length=255)),
                        ('relationship', models.CharField(blank=True, choices=[('wife', 'Wife'), ('husband', 'Husband'), ('child', 'Child'), ('spouse', 'Spouse'), ('parent', 'Parent'), ('sibling', 'Sibling'), ('other', 'Other')], max_length=50, null=True)),
                        ('relationship_label', models.CharField(blank=True, max_length=100, null=True)),
                        ('age', models.IntegerField(blank=True, null=True)),
                        ('states', models.CharField(blank=True, max_length=100, null=True)),
                        ('address', models.TextField(blank=True, null=True)),
                        ('phone', models.CharField(blank=True, max_length=50, null=True)),
                        ('notes', models.TextField(blank=True, null=True)),
                        ('percentage', models.DecimalField(blank=True, decimal_places=4, max_digits=10, null=True)),
                        ('is_deceased', models.BooleanField(default=False)),
                        ('contact_status', models.CharField(choices=[('not_contacted', 'Not Contacted'), ('attempted', 'Attempted'), ('contacted', 'Contacted'), ('responsive', 'Responsive'), ('not_responsive', 'Not Responsive'), ('wrong_number', 'Wrong Number'), ('do_not_contact', 'Do Not Contact')], default='not_contacted', max_length=20)),
                        ('last_contacted_at', models.DateTimeField(blank=True, null=True)),
                        ('created_at', models.DateTimeField(auto_now_add=True)),
                        ('updated_at', models.DateTimeField(auto_now=True)),
                        ('next_responsible_person', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='inherited_from', to='heirs.heir')),
                        ('property', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='heirs', to='properties.property')),
                    ],
                    options={
                        'db_table': 'properties_heir',
                        'ordering': ['relationship_label', 'name'],
                        'verbose_name_plural': 'Heirs',
                    },
                ),
            ],
            database_operations=[],
        ),
    ]
