# Data migration: map old heir contact_status values to new choices

from django.db import migrations


def migrate_contact_status_forward(apps, schema_editor):
    Heir = apps.get_model('heirs', 'Heir')
    # Map old values to new choices (empty string = default / no status)
    mapping = {
        'not_contacted': '',
        'contacted': 'contact_made',
        'do_not_contact': 'do_not_call',
        'responsive': '',
        'not_responsive': '',
        'wrong_number': '',
        'blank': '',  # in case 0004 was run with 'blank' before we changed to ''
        # 'attempted' stays as-is
    }
    for old_val, new_val in mapping.items():
        Heir.objects.filter(contact_status=old_val).update(contact_status=new_val)


def migrate_contact_status_backward(apps, schema_editor):
    Heir = apps.get_model('heirs', 'Heir')
    # Reverse mapping for rollback (empty string -> not_contacted)
    Heir.objects.filter(contact_status='').update(contact_status='not_contacted')
    mapping = {
        'contact_made': 'contacted',
        'do_not_call': 'do_not_contact',
    }
    for new_val, old_val in mapping.items():
        Heir.objects.filter(contact_status=new_val).update(contact_status=old_val)


class Migration(migrations.Migration):

    dependencies = [
        ('heirs', '0004_status_and_contact_status_choices'),
    ]

    operations = [
        migrations.RunPython(migrate_contact_status_forward, migrate_contact_status_backward),
    ]
