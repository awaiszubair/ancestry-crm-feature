# Generated manually

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('platform_settings', '0003_apiconfiguration_cloudtalk_api_id_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='apiconfiguration',
            name='ai_auto_response_enabled',
            field=models.BooleanField(default=False, help_text='Enable automatic AI-powered responses to inbound SMS messages'),
        ),
    ]

