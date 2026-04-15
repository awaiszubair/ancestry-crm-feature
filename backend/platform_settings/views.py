"""
Views for platform_settings app.
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework import status
from typing import Optional, Dict, Any
import requests
import base64
from .models import ApiConfiguration
from .serializers import ApiConfigurationSerializer
from users.permissions import IsAdminUser


@api_view(['GET', 'POST'])
@permission_classes([IsAdminUser])
def api_config_view(request: Request) -> Response:
    """Get or update API configuration"""
    if request.method == 'GET':
        # Get the first (and only) API configuration, or return default empty config
        config = ApiConfiguration.objects.first()
        if config:
            serializer = ApiConfigurationSerializer(config)
            return Response(serializer.data)
        else:
            # Return empty/default config instead of 404
            # This allows frontend to display empty form fields
            default_config = ApiConfiguration()
            serializer = ApiConfigurationSerializer(default_config)
            return Response(serializer.data)
    
    elif request.method == 'POST':
        # Get or create the API configuration
        config, created = ApiConfiguration.objects.get_or_create(pk=1)
        serializer = ApiConfigurationSerializer(config, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    else:
        return Response({'error': 'Method not allowed'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def test_api(request: Request) -> Response:
    """Test API credentials for a specific API provider"""
    api_name = request.data.get('api_name', '').lower()
    api_config = ApiConfiguration.objects.first()
    
    if not api_config:
        return Response({
            'success': False,
            'error': 'No API configuration found. Please configure APIs first.'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    result: Dict[str, Any] = {
        'success': False,
        'api_name': api_name,
        'message': '',
        'status_code': None,
        'error': None
    }
    
    try:
        if api_name == 'attom':
            # Test ATTOM API with a simple endpoint
            if not api_config.attom_production_key:
                result['error'] = 'ATTOM Production Key not configured'
                return Response(result, status=status.HTTP_400_BAD_REQUEST)
            
            # Try a simple test endpoint - use a basic property search endpoint
            # ATTOM API typically requires valid address parameters
            # For testing, we'll use a well-known address format
            test_url = 'https://api.gateway.attomdata.com/propertyapi/v1.0.0/property/detail'
            headers = {
                'apikey': api_config.attom_production_key,
                'accept': 'application/json'
            }
            # Use a valid test address format for ATTOM API
            # ATTOM requires address, city, and state to be properly formatted
            params = {
                'address': '1 Market St',
                'city': 'San Francisco',
                'state': 'CA',
                'zipcode': '94105'
            }
            
            response = requests.get(test_url, headers=headers, params=params, timeout=10)
            result['status_code'] = response.status_code
            
            # Check response
            if response.status_code == 200:
                result['success'] = True
                result['message'] = 'ATTOM API connection successful - API key is valid'
                result['status_code'] = response.status_code
            elif response.status_code == 401:
                result['error'] = 'Invalid API key. Please check your ATTOM Production Key.'
                result['status_code'] = response.status_code
            elif response.status_code == 403:
                result['error'] = 'API key does not have permission for this endpoint.'
                result['status_code'] = response.status_code
            elif response.status_code == 400:
                # 400 could mean invalid parameters OR invalid API key format
                # Try to parse the response to see if it's a parameter issue or auth issue
                try:
                    error_data = response.json()
                    if 'msg' in error_data.get('status', {}):
                        msg = error_data['status']['msg']
                        if 'Invalid Parameter' in msg or 'parameter' in msg.lower():
                            # Parameters are wrong but API key is valid - this is a success!
                            result['success'] = True
                            result['message'] = 'ATTOM API key is valid and authenticated successfully'
                            # Don't show the 400 status code since authentication succeeded
                            result['status_code'] = None
                        else:
                            result['error'] = f'API error: {msg}'
                            result['status_code'] = response.status_code
                    else:
                        result['error'] = f'API returned status {response.status_code}: {response.text[:200]}'
                        result['status_code'] = response.status_code
                except (ValueError, TypeError, AttributeError):
                    result['error'] = f'API returned status {response.status_code}: {response.text[:200]}'
                    result['status_code'] = response.status_code
            else:
                result['error'] = f'API returned status {response.status_code}: {response.text[:200]}'
                result['status_code'] = response.status_code
        
        elif api_name == 'reapi' or api_name == 'real_estate':
            # Test ReAPI (Real Estate API)
            if not api_config.reapi_x_api_key:
                result['error'] = 'ReAPI x-api-key not configured'
                return Response(result, status=status.HTTP_400_BAD_REQUEST)
            
            # Try a simple test endpoint
            # Note: Adjust endpoint based on actual ReAPI documentation
            test_url = 'https://api.reapi.com/v1/health'  # Placeholder - adjust as needed
            headers = {
                'x-api-key': api_config.reapi_x_api_key,
                'Content-Type': 'application/json'
            }
            
            response = requests.get(test_url, headers=headers, timeout=10)
            result['status_code'] = response.status_code
            
            if response.status_code == 200:
                result['success'] = True
                result['message'] = 'ReAPI connection successful'
            elif response.status_code == 401:
                result['error'] = 'Invalid API key. Please check your x-api-key.'
            elif response.status_code == 403:
                result['error'] = 'API key does not have permission for this endpoint.'
            else:
                result['error'] = f'API returned status {response.status_code}: {response.text[:200]}'
        
        elif api_name == 'doxpop':
            # Test Doxpop API
            if not api_config.doxpop_username or not api_config.doxpop_password:
                result['error'] = 'Doxpop Username or Password not configured'
                return Response(result, status=status.HTTP_400_BAD_REQUEST)
            
            # Test endpoint according to Doxpop documentation
            # Doxpop requires HTTP Basic Authentication over HTTPS
            # Documentation: https://sites.google.com/a/ontko.com/court-data-api/technical-documentation/request-reference
            from requests.auth import HTTPBasicAuth
            import logging
            
            logger = logging.getLogger(__name__)
            
            auth = HTTPBasicAuth(api_config.doxpop_username, api_config.doxpop_password)
            headers = {
                'Content-Type': 'application/json'
            }
            
            # Test 1: Try actors_cases.json without parameters (simplest auth test)
            # This endpoint should work with just authentication
            test_url_1 = 'https://api.doxpop.com/actors_cases.json'
            logger.info(f"Testing Doxpop auth with actors_cases.json - Username: {api_config.doxpop_username}")
            
            response_1 = requests.get(test_url_1, auth=auth, headers=headers, timeout=10)
            result['status_code'] = response_1.status_code
            result['test_1_actors_cases'] = {
                'url': test_url_1,
                'status_code': response_1.status_code,
                'response_preview': response_1.text[:200]
            }
            
            # Test 2: Try cases.json without parameters
            test_url_2 = 'https://api.doxpop.com/cases.json'
            logger.info(f"Testing Doxpop auth with cases.json - Username: {api_config.doxpop_username}")
            
            response_2 = requests.get(test_url_2, auth=auth, headers=headers, timeout=10)
            result['test_2_cases'] = {
                'url': test_url_2,
                'status_code': response_2.status_code,
                'response_preview': response_2.text[:200]
            }
            
            # Determine overall result based on responses
            if response_1.status_code == 200:
                result['success'] = True
                result['message'] = 'Doxpop API authentication successful (actors_cases.json works)'
            elif response_1.status_code == 401:
                result['error'] = 'Invalid credentials (401 Unauthorized). Please check your Username and Password.'
                result['details'] = f'actors_cases.json returned 401. Response: {response_1.text[:200]}'
            elif response_1.status_code == 403:
                if response_2.status_code == 200:
                    result['success'] = True
                    result['message'] = 'Doxpop API authentication successful (cases.json works, but actors_cases.json requires permissions)'
                elif response_2.status_code == 401:
                    result['error'] = 'Invalid credentials (401 Unauthorized). Please check your Username and Password.'
                    result['details'] = f'Both endpoints returned 401. actors_cases: {response_1.text[:200]}, cases: {response_2.text[:200]}'
                elif response_2.status_code == 403:
                    result['error'] = 'Credentials authenticated but do not have permission for these endpoints (403 Forbidden). Your account may need additional permissions or subscription level.'
                    result['details'] = f'Both endpoints returned 403. actors_cases: {response_1.text[:200]}, cases: {response_2.text[:200]}'
                else:
                    result['error'] = f'actors_cases.json returned 403, cases.json returned {response_2.status_code}'
                    result['details'] = f'actors_cases: {response_1.text[:200]}, cases: {response_2.text[:200]}'
            else:
                result['error'] = f'Unexpected status code {response_1.status_code} from actors_cases.json'
                result['details'] = f'Response: {response_1.text[:200]}'
        
        elif api_name == 'enformion':
            # Test Enformion API
            if not api_config.enformion_username or not api_config.enformion_password:
                result['error'] = 'Enformion Username or Password not configured'
                return Response(result, status=status.HTTP_400_BAD_REQUEST)
            
            # Try a simple test endpoint
            # Note: Adjust endpoint based on actual Enformion API documentation
            test_url = 'https://api.enformion.com/v1/health'  # Placeholder - adjust as needed
            credentials = base64.b64encode(
                f'{api_config.enformion_username}:{api_config.enformion_password}'.encode()
            ).decode()
            headers = {
                'Authorization': f'Basic {credentials}',
                'Content-Type': 'application/json'
            }
            
            response = requests.get(test_url, headers=headers, timeout=10)
            result['status_code'] = response.status_code
            
            if response.status_code == 200:
                result['success'] = True
                result['message'] = 'Enformion API connection successful'
            elif response.status_code == 401:
                result['error'] = 'Invalid credentials. Please check your Username and Password.'
            elif response.status_code == 403:
                result['error'] = 'Credentials do not have permission for this endpoint.'
            else:
                result['error'] = f'API returned status {response.status_code}: {response.text[:200]}'
        
        else:
            result['error'] = f'Unknown API name: {api_name}. Supported: attom, reapi, doxpop, enformion'
            return Response(result, status=status.HTTP_400_BAD_REQUEST)
    
    except requests.exceptions.Timeout:
        result['error'] = 'Request timed out. The API may be slow or unavailable.'
    except requests.exceptions.ConnectionError:
        result['error'] = 'Connection error. Could not reach the API server.'
    except Exception as e:
        result['error'] = f'Unexpected error: {str(e)}'
    
    status_code = status.HTTP_200_OK if result['success'] else status.HTTP_400_BAD_REQUEST
    return Response(result, status=status_code)
