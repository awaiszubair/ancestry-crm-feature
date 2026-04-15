"""
CloudTalk communication provider implementation.
"""
import requests
from requests.auth import HTTPBasicAuth
from typing import Optional, Dict, Any, List
from .base import BaseCommunicationProvider
from platform_settings.models import ApiConfiguration
from django.contrib.auth.models import User


class CloudTalkProvider(BaseCommunicationProvider):
    """CloudTalk implementation of communication provider"""
    
    BASE_URL = "https://my.cloudtalk.io/api"
    
    def __init__(self, config: Optional[ApiConfiguration] = None):
        """
        Initialize CloudTalk provider.
        
        Args:
            config: ApiConfiguration instance (fetches from DB if not provided)
        """
        self.config = config or ApiConfiguration.objects.first()
    
    def _get_auth(self) -> Optional[HTTPBasicAuth]:
        """Get Basic Authentication for CloudTalk API"""
        if not self.config or not self.config.cloudtalk_api_id or not self.config.cloudtalk_api_key:
            return None
        
        # CloudTalk uses Basic Auth: API ID as username, API Key as password
        return HTTPBasicAuth(self.config.cloudtalk_api_id, self.config.cloudtalk_api_key)
    
    def _get_headers(self) -> Dict[str, str]:
        """Get headers for CloudTalk API (without auth, using Basic Auth instead)"""
        return {
            'Content-Type': 'application/json'
        }
    
    def get_agents(self) -> List[Dict[str, Any]]:
        """Get list of agents from CloudTalk API"""
        import logging
        logger = logging.getLogger(__name__)
        
        auth = self._get_auth()
        if not auth:
            return []
        
        headers = self._get_headers()
        
        try:
            url = f"{self.BASE_URL}/agents/index.json"
            response = requests.get(url, headers=headers, auth=auth, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                response_data = data.get('responseData', {})
                agents = response_data.get('data', [])
                agents_list = agents if isinstance(agents, list) else []
                
                # Extract Agent objects from the nested structure
                # CloudTalk returns: {"data": [{"Agent": {...}}]}
                extracted_agents = []
                for item in agents_list:
                    agent_obj = item.get('Agent', {})
                    if agent_obj:
                        extracted_agents.append(agent_obj)
                
                return extracted_agents
            else:
                logger.error(f"CloudTalk get_agents error: {response.status_code} - {response.text[:200]}")
                return []
        except Exception as e:
            logger.error(f"CloudTalk get_agents exception: {str(e)}")
            return []
    
    def get_agent_id_by_user(self, user: Optional[User]) -> Optional[int]:
        """Get CloudTalk agent_id by matching user name/email with agent name"""
        import logging
        logger = logging.getLogger(__name__)
        
        if not user:
            return None
        
        agents = self.get_agents()
        if not agents:
            return None
        
        # Try to match by email first, then by name
        user_email = user.email.lower().strip() if user.email else ''
        user_full_name = user.get_full_name().lower().strip() if user.get_full_name() else ''
        user_first_name = user.first_name.lower().strip() if user.first_name else ''
        user_last_name = user.last_name.lower().strip() if user.last_name else ''
        user_username = user.username.lower().strip() if user.username else ''
        
        for agent in agents:
            # Agent data is already extracted from the nested "Agent" object
            agent_id = agent.get('id')
            agent_name = agent.get('name')
            agent_firstname = agent.get('firstname', '')
            agent_lastname = agent.get('lastname', '')
            agent_email = agent.get('email')
            
            # Build full name from firstname + lastname, fallback to name
            agent_full_name = f"{agent_firstname} {agent_lastname}".strip() if agent_firstname or agent_lastname else (agent_name or '')
            
            # Convert to strings and normalize
            agent_name = str(agent_name or '').lower().strip()
            agent_full_name = str(agent_full_name or '').lower().strip()
            agent_email = str(agent_email or '').lower().strip()
            
            if not agent_id:
                continue
            
            # Match by email (exact match)
            if user_email and agent_email and user_email == agent_email:
                return int(agent_id)
            
            # Match by full name (exact match) - try both agent_name and agent_full_name
            if user_full_name:
                if agent_full_name and user_full_name == agent_full_name:
                    return int(agent_id)
                if agent_name and user_full_name == agent_name:
                    return int(agent_id)
            
            # Match by first and last name (exact match)
            if user_first_name and user_last_name:
                full_name_match = f"{user_first_name} {user_last_name}"
                if agent_full_name and full_name_match == agent_full_name:
                    return int(agent_id)
                if agent_name and full_name_match == agent_name:
                    return int(agent_id)
            
            # Match by username with agent name
            if user_username and agent_name and user_username in agent_name:
                return int(agent_id)
            
            # Match by first name only (partial match - less strict)
            if user_first_name and agent_name and user_first_name in agent_name:
                return int(agent_id)
        
        return None
    
    def _format_phone_number(self, phone_number: str) -> str:
        """Format phone number to E.164 format (+1XXXXXXXXXX)"""
        if not phone_number:
            return phone_number
        # Remove all formatting characters
        cleaned = phone_number.replace('-', '').replace(' ', '').replace('(', '').replace(')', '').strip()
        # Handle if it already has + sign
        has_plus = cleaned.startswith('+')
        if has_plus:
            cleaned = cleaned[1:]  # Remove + temporarily
        # Remove leading 1 if it's a US number with country code already
        if cleaned.startswith('1') and len(cleaned) == 11:
            cleaned = cleaned[1:]
        # Add +1 for US numbers
        return '+1' + cleaned
    
    def send_sms(self, to_number: str, message: str, from_number: Optional[str] = None) -> Dict[str, Any]:
        """Send SMS via CloudTalk"""
        auth = self._get_auth()
        if not auth:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'CloudTalk credentials not configured. Please add them in Settings.'
            }
        
        headers = self._get_headers()
        
        if not from_number:
            from_number = self.get_phone_number()
        
        # Ensure phone numbers are in E.164 format (with +)
        # The to_number should already be normalized by the view, but ensure it's correct
        if to_number:
            to_number = self._format_phone_number(to_number)
        
        # Format from_number - clean formatting and ensure E.164 format
        if not from_number:
            from_number = self.get_phone_number()
        
        # CloudTalk requires 'from' field - ensure we have it
        if not from_number:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'CloudTalk phone number (from) not configured. Please add it in Settings.'
            }
        
        # Format the from_number to E.164 format
        from_number = self._format_phone_number(from_number)
        
        try:
            # CloudTalk SMS API endpoint: https://my.cloudtalk.io/api/sms/send.json
            url = f"{self.BASE_URL}/sms/send.json"
            
            # Build payload - CloudTalk uses 'recipient', 'message', and 'sender'
            payload = {
                'recipient': to_number,
                'message': message,
                'sender': from_number,
            }
            
            response = requests.post(url, json=payload, headers=headers, auth=auth, timeout=30)
            
            # Check if response has content before parsing JSON
            if response.status_code == 200:
                try:
                    if response.content:
                        data = response.json()
                        
                        # CloudTalk returns response in format: {"responseData": {"success": "true|false", "data": "..."}}
                        response_data = data.get('responseData', {})
                        
                        if isinstance(response_data, dict):
                            success_str = response_data.get('success', 'false')
                            success = success_str.lower() == 'true' if isinstance(success_str, str) else bool(success_str)
                            data_content = response_data.get('data', '')
                            
                            # Parse the data field - it can be a dict string or an error message
                            if success:
                                # Success case: data contains dict string with recipient, message, sender, country_code
                                # Try to parse it as JSON if it's a string representation
                                try:
                                    if isinstance(data_content, str):
                                        # Try to parse as JSON string
                                        import json
                                        import ast
                                        # Handle both JSON and Python dict string formats
                                        try:
                                            parsed_data = json.loads(data_content)
                                        except (json.JSONDecodeError, ValueError):
                                            # Try Python literal eval
                                            parsed_data = ast.literal_eval(data_content)
                                        
                                        # Extract message ID if available
                                        message_id = parsed_data.get('id') or parsed_data.get('message_id') or parsed_data.get('sid', '')
                                    else:
                                        parsed_data = data_content
                                        message_id = parsed_data.get('id') or parsed_data.get('message_id') or parsed_data.get('sid', '')
                                except Exception:
                                    # If parsing fails, use the raw data
                                    parsed_data = data_content
                                    message_id = 'cloudtalk_sms_sent'
                                
                                return {
                                    'success': True,
                                    'provider_sid': str(message_id) if message_id else 'cloudtalk_sms_sent',
                                    'error': None,
                                    'response_data': response_data  # Include full response for debugging
                                }
                            else:
                                # Error case: data contains error message
                                error_msg = data_content if isinstance(data_content, str) else str(data_content)
                                return {
                                    'success': False,
                                    'provider_sid': None,
                                    'error': error_msg or 'SMS send failed',
                                    'response_data': response_data
                                }
                        else:
                            # Fallback: try to extract message ID from top level
                            message_id = data.get('id') or data.get('message_id') or data.get('sid', '')
                            return {
                                'success': True,
                                'provider_sid': str(message_id) if message_id else 'cloudtalk_sms_sent',
                                'error': None,
                                'response_data': data
                            }
                    else:
                        # Empty response but 200 status - assume success
                        return {
                            'success': True,
                            'provider_sid': 'cloudtalk_sms_sent',
                            'error': None
                        }
                except ValueError as e:
                    # Response is not valid JSON
                    return {
                        'success': False,
                        'provider_sid': None,
                        'error': f'CloudTalk API returned invalid JSON: {response.text[:200]}',
                        'raw_response': response.text[:500]
                    }
            else:
                # Handle error response - CloudTalk returns errors in responseData.message format
                error_msg = 'Unknown error'
                try:
                    if response.content:
                        error_data = response.json()
                        # CloudTalk error format: {'responseData': {'success': False, 'message': '...'}}
                        if isinstance(error_data, dict):
                            response_data = error_data.get('responseData', {})
                            if isinstance(response_data, dict) and 'message' in response_data:
                                error_msg = response_data.get('message', 'Bad Request')
                            elif 'error' in error_data:
                                error_obj = error_data.get('error', {})
                                error_msg = error_obj.get('message', str(error_obj)) if isinstance(error_obj, dict) else str(error_obj)
                            else:
                                error_msg = str(error_data)
                        else:
                            error_msg = str(error_data)
                except (ValueError, AttributeError):
                    # Response is not JSON, use text content
                    error_msg = response.text[:200] if response.text else f'HTTP {response.status_code}'
                
                return {
                    'success': False,
                    'provider_sid': None,
                    'error': f'CloudTalk API error (HTTP {response.status_code}): {error_msg}'
                }
        except requests.exceptions.RequestException as e:
            return {
                'success': False,
                'provider_sid': None,
                'error': f'CloudTalk request failed: {str(e)}'
            }
        except Exception as e:
            return {
                'success': False,
                'provider_sid': None,
                'error': f'CloudTalk error: {str(e)}'
            }
    
    def make_call(self, to_number: str, from_number: Optional[str] = None, user: Optional[User] = None) -> Dict[str, Any]:
        """Make call via CloudTalk"""
        auth = self._get_auth()
        if not auth:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'CloudTalk credentials not configured. Please add them in Settings.'
            }
        
        headers = self._get_headers()
        
        # Get agent_id by matching user with CloudTalk agents
        agent_id = self.get_agent_id_by_user(user)
        if not agent_id:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'Could not find matching CloudTalk agent for current user. Please ensure your name/email matches an agent in CloudTalk.'
            }
        
        # Format phone number to E.164 format for callee_number
        if to_number:
            callee_number = self._format_phone_number(to_number)
            # CloudTalk expects E.164 format with + sign
            if not callee_number.startswith('+'):
                # Ensure it has + sign
                if callee_number.startswith('1') and len(callee_number) == 11:
                    callee_number = '+' + callee_number
                else:
                    callee_number = '+1' + callee_number.replace('-', '').replace(' ', '').replace('(', '').replace(')', '')
        else:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'Phone number is required'
            }
        
        try:
            # CloudTalk Calls API endpoint: https://my.cloudtalk.io/api/calls/create.json
            url = f"{self.BASE_URL}/calls/create.json"
            
            # CloudTalk calls API requires agent_id and callee_number
            payload = {
                'agent_id': agent_id,
                'callee_number': callee_number,
            }
            
            response = requests.post(url, json=payload, headers=headers, auth=auth, timeout=30)
            
            # Check if response has content before parsing JSON
            if response.status_code == 200:
                try:
                    if response.content:
                        data = response.json()
                        # CloudTalk returns response in format: {"responseData": {"id": ..., ...}}
                        response_data = data.get('responseData', {})
                        if isinstance(response_data, dict):
                            call_id = response_data.get('id') or response_data.get('call_id') or response_data.get('sid', '')
                        else:
                            # Fallback to top-level fields
                            call_id = data.get('id') or data.get('call_id') or data.get('sid', '')
                        
                        return {
                            'success': True,
                            'provider_sid': str(call_id) if call_id else 'cloudtalk_call_initiated',
                            'error': None
                        }
                    else:
                        # Empty response but 200 status - assume success
                        return {
                            'success': True,
                            'provider_sid': 'cloudtalk_call_initiated',
                            'error': None
                        }
                except ValueError:
                    # Response is not valid JSON
                    return {
                        'success': False,
                        'provider_sid': None,
                        'error': f'CloudTalk API returned invalid JSON: {response.text[:200]}'
                    }
            else:
                # Handle error response - CloudTalk returns errors in responseData format
                error_msg = 'Unknown error'
                try:
                    if response.content:
                        error_data = response.json()
                        # CloudTalk error format: {'responseData': {'status': 406, 'message': '...'}}
                        response_data = error_data.get('responseData', {})
                        if isinstance(response_data, dict):
                            error_msg = response_data.get('message', str(response_data))
                        else:
                            error_msg = error_data.get('error', {}).get('message', str(error_data)) if isinstance(error_data.get('error'), dict) else str(error_data)
                except (ValueError, AttributeError):
                    # Response is not JSON, use text content
                    error_msg = response.text[:200] if response.text else f'HTTP {response.status_code}'
                
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f"CloudTalk API error (HTTP {response.status_code}): {error_msg}")
                
                return {
                    'success': False,
                    'provider_sid': None,
                    'error': f'CloudTalk API error (HTTP {response.status_code}): {error_msg}'
                }
        except requests.exceptions.RequestException as e:
            return {
                'success': False,
                'provider_sid': None,
                'error': f'CloudTalk request failed: {str(e)}'
            }
        except Exception as e:
            return {
                'success': False,
                'provider_sid': None,
                'error': f'CloudTalk error: {str(e)}'
            }
    
    def is_configured(self) -> bool:
        """Check if CloudTalk is configured"""
        if not self.config:
            return False
        return bool(
            self.config.cloudtalk_api_id and
            self.config.cloudtalk_api_key
        )
    
    def get_phone_number(self) -> Optional[str]:
        """Get CloudTalk phone number"""
        if not self.config:
            return None
        # CloudTalk phone number is optional, can use default
        if self.config.cloudtalk_phone_number:
            return str(self.config.cloudtalk_phone_number)
        return None
    
    def get_provider_name(self) -> str:
        """Get provider name"""
        return 'cloudtalk'

