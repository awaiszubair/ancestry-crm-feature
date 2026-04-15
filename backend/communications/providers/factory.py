"""
Factory for getting the active communication provider.
"""
from typing import Optional
from platform_settings.models import ApiConfiguration
from .twilio_provider import TwilioProvider
from .cloudtalk_provider import CloudTalkProvider
from .base import BaseCommunicationProvider


def get_communication_provider(config: Optional[ApiConfiguration] = None) -> Optional[BaseCommunicationProvider]:
    """
    Get the active communication provider based on configuration.
    
    Args:
        config: ApiConfiguration instance (fetches from DB if not provided)
    
    Returns:
        Active provider instance, or None if no provider is configured
    """
    if config is None:
        config = ApiConfiguration.objects.first()
    
    if not config:
        return None
    
    # Get provider selection (default to 'twilio' for backward compatibility)
    provider_name = getattr(config, 'communication_provider', 'twilio') or 'twilio'
    
    if provider_name == 'cloudtalk':
        provider: BaseCommunicationProvider = CloudTalkProvider(config)
        if provider.is_configured():
            return provider
    elif provider_name == 'twilio':
        provider = TwilioProvider(config)
        if provider.is_configured():
            return provider
    
    # Fallback: try Twilio if selected provider not configured
    if provider_name != 'twilio':
        fallback_provider = TwilioProvider(config)
        if fallback_provider.is_configured():
            return fallback_provider
    
    return None


