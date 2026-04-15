"""
Management command to generate API keys for third-party clients.
"""
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from third_party_api.models import APIKey
from django.utils import timezone
from datetime import timedelta
from typing import Optional, Any


class Command(BaseCommand):
    help = 'Generate a new API key for a third-party client'

    def add_arguments(self, parser: Any) -> None:
        parser.add_argument(
            '--name',
            type=str,
            required=True,
            help='Name/description for this API key'
        )
        parser.add_argument(
            '--client',
            type=str,
            required=True,
            help='Name of the client/organization'
        )
        parser.add_argument(
            '--user-id',
            type=int,
            help='ID of the user creating this key (optional)'
        )
        parser.add_argument(
            '--expires-days',
            type=int,
            help='Number of days until key expires (optional)'
        )

    def handle(self, *args: Any, **options: Any) -> None:
        name = options['name']
        client_name = options['client']
        user_id = options.get('user_id')
        expires_days = options.get('expires_days')
        
        # Get user if provided
        user: Optional[User] = None
        if user_id:
            try:
                user = User.objects.get(id=user_id)
            except User.DoesNotExist:
                self.stdout.write(
                    self.style.WARNING(f'User with ID {user_id} not found. Creating key without user.')
                )
        
        # Calculate expiration date if provided
        expires_at = None
        if expires_days:
            expires_at = timezone.now() + timedelta(days=expires_days)
        
        # Create API key
        api_key = APIKey.objects.create(
            name=name,
            client_name=client_name,
            created_by=user,
            expires_at=expires_at,
        )
        
        self.stdout.write(
            self.style.SUCCESS(f'\nAPI Key generated successfully!\n')
        )
        self.stdout.write(f'Key ID: {api_key.id}')  # type: ignore[attr-defined]
        self.stdout.write(f'Name: {api_key.name}')
        self.stdout.write(f'Client: {api_key.client_name}')
        self.stdout.write(f'Key: {api_key.key}')
        self.stdout.write(f'Active: {api_key.is_active}')
        if expires_at:
            self.stdout.write(f'Expires: {expires_at}')
        self.stdout.write(
            self.style.WARNING(
                f'\n⚠️  IMPORTANT: Save this key securely. It cannot be retrieved later.\n'
                f'Use it in the Authorization header as: Bearer {api_key.key}\n'
            )
        )


