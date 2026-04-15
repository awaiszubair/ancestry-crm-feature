"""
Twilio communication provider implementation.
"""
from typing import Optional, Dict, Any
from .base import BaseCommunicationProvider
from platform_settings.models import ApiConfiguration


class TwilioProvider(BaseCommunicationProvider):
    """Twilio implementation of communication provider"""
    
    def __init__(self, config: Optional[ApiConfiguration] = None):
        """
        Initialize Twilio provider.
        
        Args:
            config: ApiConfiguration instance (fetches from DB if not provided)
        """
        self.config: Optional[ApiConfiguration] = config or ApiConfiguration.objects.first()
        self._client: Optional[Any] = None
    
    def _get_client(self) -> Optional[Any]:
        """Get or create Twilio client"""
        if self._client is None:
            try:
                from twilio.rest import Client
                if self.config and self.config.twilio_account_sid and self.config.twilio_auth_token:
                    self._client = Client(
                        self.config.twilio_account_sid,
                        self.config.twilio_auth_token
                    )
            except ImportError:
                pass
            except Exception:
                pass
        return self._client
    
    def send_sms(self, to_number: str, message: str, from_number: Optional[str] = None) -> Dict[str, Any]:
        """Send SMS via Twilio"""
        client = self._get_client()
        if not client:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'Twilio client not available. Please check credentials.'
            }
        
        if not from_number:
            from_number = self.get_phone_number()
        
        if not from_number:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'Twilio phone number not configured'
            }
        
        try:
            twilio_message = client.messages.create(
                body=message,
                from_=from_number,
                to=to_number
            )
            return {
                'success': True,
                'provider_sid': twilio_message.sid,
                'error': None
            }
        except Exception as e:
            return {
                'success': False,
                'provider_sid': None,
                'error': str(e)
            }
    
    def make_call(self, to_number: str, from_number: Optional[str] = None, user: Optional[Any] = None) -> Dict[str, Any]:
        """Make call via Twilio"""
        client = self._get_client()
        if not client:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'Twilio client not available. Please check credentials.'
            }
        
        if not from_number:
            from_number = self.get_phone_number()
        
        if not from_number:
            return {
                'success': False,
                'provider_sid': None,
                'error': 'Twilio phone number not configured'
            }
        
        try:
            call = client.calls.create(
                twiml=f'<Response><Dial>{to_number}</Dial></Response>',
                from_=from_number,
                to=to_number
            )
            return {
                'success': True,
                'provider_sid': call.sid,
                'error': None
            }
        except Exception as e:
            return {
                'success': False,
                'provider_sid': None,
                'error': str(e)
            }
    
    def is_configured(self) -> bool:
        """Check if Twilio is configured"""
        if not self.config:
            return False
        return bool(
            self.config.twilio_account_sid and
            self.config.twilio_auth_token and
            self.config.twilio_phone_number
        )
    
    def get_phone_number(self) -> Optional[str]:
        """Get Twilio phone number"""
        if not self.config or not self.config.twilio_phone_number:
            return None
        return str(self.config.twilio_phone_number)
    
    def get_provider_name(self) -> str:
        """Get provider name"""
        return 'twilio'


