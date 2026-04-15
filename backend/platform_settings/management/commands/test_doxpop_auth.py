"""
Django management command to test Doxpop API authentication.
Usage: python manage.py test_doxpop_auth
"""
from django.core.management.base import BaseCommand
from platform_settings.models import ApiConfiguration
from requests.auth import HTTPBasicAuth
import requests
from typing import Dict, Any


class Command(BaseCommand):
    help = 'Test Doxpop API authentication and endpoints'

    def handle(self, *args: tuple, **options: dict) -> None:
        """Test Doxpop API authentication."""
        api_config = ApiConfiguration.objects.first()
        
        if not api_config:
            self.stdout.write(self.style.ERROR('No API configuration found. Please configure APIs first.'))
            return
        
        if not api_config.doxpop_username or not api_config.doxpop_password:
            self.stdout.write(self.style.ERROR('Doxpop Username or Password not configured.'))
            return
        
        self.stdout.write(self.style.SUCCESS(f'\nTesting Doxpop API Authentication'))
        self.stdout.write(f'Username: {api_config.doxpop_username}')
        self.stdout.write(f'Password: {"*" * len(api_config.doxpop_password) if api_config.doxpop_password else "NOT SET"}\n')
        
        auth = HTTPBasicAuth(api_config.doxpop_username, api_config.doxpop_password)
        headers = {
            'Content-Type': 'application/json'
        }
        
        # Test 1: actors_cases.json (simplest endpoint, should work with just auth)
        self.stdout.write(self.style.WARNING('\n=== Test 1: actors_cases.json (no parameters) ==='))
        test_url_1 = 'https://api.doxpop.com/actors_cases.json'
        self.stdout.write(f'URL: {test_url_1}')
        
        try:
            response_1 = requests.get(test_url_1, auth=auth, headers=headers, timeout=10)
            self.stdout.write(f'Status Code: {response_1.status_code}')
            self.stdout.write(f'Response Headers: {dict(response_1.headers)}')
            
            if response_1.status_code == 200:
                self.stdout.write(self.style.SUCCESS('✓ Authentication successful!'))
                self.stdout.write(f'Response preview: {response_1.text[:300]}')
            elif response_1.status_code == 401:
                self.stdout.write(self.style.ERROR('✗ Invalid credentials (401 Unauthorized)'))
                self.stdout.write(f'Response: {response_1.text[:500]}')
            elif response_1.status_code == 403:
                self.stdout.write(self.style.WARNING('⚠ Credentials authenticated but no permission (403 Forbidden)'))
                self.stdout.write(f'Response: {response_1.text[:500]}')
            else:
                self.stdout.write(self.style.ERROR(f'✗ Unexpected status code: {response_1.status_code}'))
                self.stdout.write(f'Response: {response_1.text[:500]}')
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'✗ Error: {str(e)}'))
        
        # Test 2: cases.json (endpoint for case_number searches)
        self.stdout.write(self.style.WARNING('\n=== Test 2: cases.json (no parameters) ==='))
        test_url_2 = 'https://api.doxpop.com/cases.json'
        self.stdout.write(f'URL: {test_url_2}')
        
        try:
            response_2 = requests.get(test_url_2, auth=auth, headers=headers, timeout=10)
            self.stdout.write(f'Status Code: {response_2.status_code}')
            
            if response_2.status_code == 200:
                self.stdout.write(self.style.SUCCESS('✓ Authentication successful!'))
                self.stdout.write(f'Response preview: {response_2.text[:300]}')
            elif response_2.status_code == 401:
                self.stdout.write(self.style.ERROR('✗ Invalid credentials (401 Unauthorized)'))
                self.stdout.write(f'Response: {response_2.text[:500]}')
            elif response_2.status_code == 403:
                self.stdout.write(self.style.WARNING('⚠ Credentials authenticated but no permission (403 Forbidden)'))
                self.stdout.write(f'Response: {response_2.text[:500]}')
            else:
                self.stdout.write(self.style.ERROR(f'✗ Unexpected status code: {response_2.status_code}'))
                self.stdout.write(f'Response: {response_2.text[:500]}')
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'✗ Error: {str(e)}'))
        
        # Test 3: cases.json with case_number parameter
        self.stdout.write(self.style.WARNING('\n=== Test 3: cases.json with case_number parameter ==='))
        test_url_3 = 'https://api.doxpop.com/cases.json'
        test_case_number = '45D10-2507-MF-000521'  # Example from the error
        params = {'case_number': test_case_number}
        self.stdout.write(f'URL: {test_url_3}')
        self.stdout.write(f'Parameters: {params}')
        
        try:
            response_3 = requests.get(test_url_3, auth=auth, headers=headers, params=params, timeout=10)
            self.stdout.write(f'Status Code: {response_3.status_code}')
            
            if response_3.status_code == 200:
                self.stdout.write(self.style.SUCCESS('✓ Request successful!'))
                self.stdout.write(f'Response preview: {response_3.text[:300]}')
            elif response_3.status_code == 401:
                self.stdout.write(self.style.ERROR('✗ Invalid credentials (401 Unauthorized)'))
                self.stdout.write(f'Response: {response_3.text[:500]}')
            elif response_3.status_code == 403:
                self.stdout.write(self.style.ERROR('✗ 403 Forbidden - This user does not have access to this resource'))
                self.stdout.write(f'Response: {response_3.text[:500]}')
                self.stdout.write(self.style.WARNING('\nThis could mean:'))
                self.stdout.write('  1. Your account does not have permission to search by case_number')
                self.stdout.write('  2. Your subscription level does not include this feature')
                self.stdout.write('  3. The case_number format or value is not allowed for your account')
            else:
                self.stdout.write(self.style.ERROR(f'✗ Unexpected status code: {response_3.status_code}'))
                self.stdout.write(f'Response: {response_3.text[:500]}')
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'✗ Error: {str(e)}'))
        
        self.stdout.write(self.style.SUCCESS('\n=== Testing Complete ==='))
        self.stdout.write('\nTo test with curl, use:')
        self.stdout.write(f'  curl -u "{api_config.doxpop_username}:YOUR_PASSWORD" "https://api.doxpop.com/actors_cases.json"')
        self.stdout.write(f'  curl -u "{api_config.doxpop_username}:YOUR_PASSWORD" "https://api.doxpop.com/cases.json?case_number=45D10-2507-MF-000521"')
