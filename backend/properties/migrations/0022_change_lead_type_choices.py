# Generated manually

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('properties', '0021_property_county'),
    ]

    operations = [
        migrations.AlterField(
            model_name='property',
            name='lead_type',
            field=models.CharField(blank=True, choices=[('mf', 'MF'), ('mf_deceased', 'MF Deceased'), ('victim', 'Victim'), ('surplus', 'Surplus'), ('other', 'Other')], max_length=20, null=True),
        ),
    ]
