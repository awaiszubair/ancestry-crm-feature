"""
Data migration: copy existing PropertyNote.image values into NoteAttachment records.
"""
import os
import mimetypes
from django.db import migrations


def migrate_images_forward(apps, schema_editor):
    PropertyNote = apps.get_model('property_details', 'PropertyNote')
    NoteAttachment = apps.get_model('property_details', 'NoteAttachment')

    notes_with_images = PropertyNote.objects.exclude(image='').exclude(image__isnull=True)
    for note in notes_with_images:
        file_name = os.path.basename(note.image.name)
        mime_type, _ = mimetypes.guess_type(file_name)
        try:
            file_size = note.image.size
        except Exception:
            file_size = 0

        NoteAttachment.objects.create(
            note=note,
            file=note.image.name,  # reuse the same storage path
            file_name=file_name,
            file_size=file_size,
            file_type=mime_type or 'application/octet-stream',
        )


def migrate_images_backward(apps, schema_editor):
    # Reverse: delete NoteAttachment records that were created from old images.
    # The original image field data is untouched, so nothing else to undo.
    NoteAttachment = apps.get_model('property_details', 'NoteAttachment')
    NoteAttachment.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('property_details', '0008_noteattachment'),
    ]

    operations = [
        migrations.RunPython(migrate_images_forward, migrate_images_backward),
    ]
