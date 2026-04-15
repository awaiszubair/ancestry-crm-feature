"""
Drop Cowboy provider for AI Ringless Voicemails.
"""
import os
import requests
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class DropCowboyProvider:
    """Provider class for Drop Cowboy API integration"""
    
    def __init__(self) -> None:
        # Provide fallback manual parse of .env if it wasn't loaded
        env_vars = {}
        try:
            env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), '.env')
            if os.path.exists(env_path):
                with open(env_path, 'r') as f:
                    for line in f:
                        line = line.strip()
                        if line and not line.startswith('#') and '=' in line:
                            k, v = line.split('=', 1)
                            env_vars[k.strip()] = v.strip()
        except Exception as e:
            logger.error(f"Failed to read local .env: {e}")

        self.team_id = os.environ.get('DROPCOWBOY_TEAM_ID') or env_vars.get('DROPCOWBOY_TEAM_ID')
        self.secret = os.environ.get('DROPCOWBOY_SECRET') or env_vars.get('DROPCOWBOY_SECRET')
        self.brand_id = os.environ.get('DROPCOWBOY_DEFAULT_BRAND_ID') or os.environ.get('DROPCOWBOY_BRAND_ID') or env_vars.get('DROPCOWBOY_DEFAULT_BRAND_ID') or env_vars.get('DROPCOWBOY_BRAND_ID')
        self.forwarding_number = os.environ.get('DROPCOWBOY_FORWARDING_NUMBER') or env_vars.get('DROPCOWBOY_FORWARDING_NUMBER')
        self.base_url = "https://api.dropcowboy.com/v1/rvm"

        # Export them to os.environ so other places like callback_url extraction can find it
        if self.team_id: os.environ['DROPCOWBOY_TEAM_ID'] = self.team_id
        if self.secret: os.environ['DROPCOWBOY_SECRET'] = self.secret
        if self.brand_id: os.environ['DROPCOWBOY_DEFAULT_BRAND_ID'] = self.brand_id
        if self.forwarding_number: os.environ['DROPCOWBOY_FORWARDING_NUMBER'] = self.forwarding_number
        if 'DROPCOWBOY_CALLBACK_URL' in env_vars: os.environ['DROPCOWBOY_CALLBACK_URL'] = env_vars['DROPCOWBOY_CALLBACK_URL']
        if 'DROPCOWBOY_CALLBACK_BASE_URL' in env_vars: os.environ['DROPCOWBOY_CALLBACK_BASE_URL'] = env_vars['DROPCOWBOY_CALLBACK_BASE_URL']

    def is_configured(self) -> bool:
        """Check if required credentials exist"""
        return bool(self.team_id and self.secret and self.brand_id)

    def send_ai_voicemail(self, to_number: str, tts_body: str, voice_id: str, foreign_id: Optional[str] = None) -> Dict[str, Any]:
        """Send a dynamic AI Text-to-Speech voicemail"""
        if not self.is_configured():
            return {'success': False, 'error': 'Drop Cowboy credentials not configured in environment.'}

        # Parse base_url from whatever the user put in `.env` (it might be the full bulk-ai-voicemail url, so let's extract base)
        callback_base = os.environ.get('DROPCOWBOY_CALLBACK_BASE_URL') or os.environ.get('DROPCOWBOY_CALLBACK_URL', 'https://your-domain.com')
        if '/api/' in callback_base:
            callback_base = callback_base.split('/api/')[0]
            
        payload = {
            "team_id": self.team_id,
            "secret": self.secret,
            "brand_id": self.brand_id,
            "phone_number": to_number,
            "voice_id": voice_id,
            "tts_body": tts_body,
            "forwarding_number": self.forwarding_number,
            "callback_url": f"{callback_base}/api/communications/webhook/dropcowboy/?token={os.environ.get('SMS_WEBHOOK_TOKEN', 'Y52SZaSjHh6RA7X34Qfv')}"
        }

        if foreign_id:
            payload["foreign_id"] = str(foreign_id)

        try:
            response = requests.post(self.base_url, json=payload, headers={"Content-Type": "application/json"})
            response.raise_for_status()
            data = response.json()
            return {
                'success': True,
                'provider_sid': data.get('request_id', str(foreign_id)),
                'data': data
            }
        except requests.exceptions.RequestException as e:
            error_msg = str(e)
            if hasattr(e, 'response') and e.response is not None:
                try:
                    error_msg = e.response.json()
                except ValueError:
                    error_msg = e.response.text
            
            logger.error(f"Drop Cowboy API Error: {error_msg}")
            return {'success': False, 'error': str(error_msg)}