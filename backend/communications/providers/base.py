"""
Base abstract class for communication providers.
"""
from abc import ABC, abstractmethod
from typing import Optional, Dict, Any, Union


class BaseCommunicationProvider(ABC):
    """
    Abstract base class for communication providers (Twilio, CloudTalk, etc.)
    
    All communication providers must implement these methods to ensure
    consistent interface across different services.
    """
    
    @abstractmethod
    def send_sms(self, to_number: str, message: str, from_number: Optional[str] = None) -> Dict[str, Any]:
        """
        Send an SMS message.
        
        Args:
            to_number: Recipient phone number (E.164 format)
            message: Message text to send
            from_number: Sender phone number (optional, uses default if not provided)
        
        Returns:
            Dict with keys:
                - success: bool
                - provider_sid: str (provider-specific message ID)
                - error: Optional[str] (error message if failed)
        """
        pass
    
    @abstractmethod
    def make_call(self, to_number: str, from_number: Optional[str] = None, user: Optional[Any] = None) -> Dict[str, Any]:
        """
        Initiate a phone call.
        
        Args:
            to_number: Recipient phone number (E.164 format)
            from_number: Caller phone number (optional, uses default if not provided)
            user: User object (optional, used by some providers like CloudTalk to match agent)
        
        Returns:
            Dict with keys:
                - success: bool
                - provider_sid: str (provider-specific call ID)
                - error: Optional[str] (error message if failed)
        """
        pass
    
    @abstractmethod
    def is_configured(self) -> bool:
        """
        Check if the provider is properly configured with required credentials.
        
        Returns:
            True if configured, False otherwise
        """
        pass
    
    @abstractmethod
    def get_phone_number(self) -> Optional[str]:
        """
        Get the default phone number for this provider.
        
        Returns:
            Phone number in E.164 format, or None if not configured
        """
        pass
    
    @abstractmethod
    def get_provider_name(self) -> str:
        """
        Get the name of this provider.
        
        Returns:
            Provider name (e.g., 'twilio', 'cloudtalk')
        """
        pass


