"""
Service for ATTOM API enrichment operations.
"""
from typing import Optional, Dict, Any, List, Tuple
import json
import logging
import requests
import pandas as pd
from urllib.parse import urlencode

from properties.models import Property
from platform_settings.models import ApiConfiguration
from properties.services.property_service import merge_property_data
from ..helper.enrichment_helper import log_api_call
from ..helper.request_helper import get_user_from_request
from ..constants import (
    ATTOM_API_ENDPOINT,
    API_NAME_ATTOM,
    HEADER_API_KEY,
    HEADER_ACCEPT,
    HEADER_VALUE_JSON,
    HTTP_STATUS_OK,
    HTTP_STATUS_BAD_REQUEST,
    REQUEST_TIMEOUT_SECONDS,
    ERROR_TEXT_MAX_LENGTH,
    RESPONSE_TEXT_MAX_LENGTH,
    ERROR_CREDENTIALS_NOT_CONFIGURED,
    ERROR_ADDRESS_REQUIRED,
    ERROR_CITY_REQUIRED,
    ERROR_STATE_REQUIRED,
    MESSAGE_ENRICHMENT_SUCCESS,
    MESSAGE_NO_NEW_DATA,
    ATTOM_RESPONSE_PROPERTY_PATH,
    ATTOM_RESPONSE_OWNER_NAME_PATH,
    ATTOM_RESPONSE_VALUATION_PATH,
    ATTOM_RESPONSE_AUCTION_DATE_PATH,
    ATTOM_RESPONSE_JUDGMENT_PATH,
    ATTOM_PARAM_ADDRESS1,
    ATTOM_PARAM_ADDRESS2,
    ATTOM_PARAM_CITY,
    ATTOM_PARAM_STATE,
    ERROR_RESPONSE_KEY_STATUS,
    ERROR_RESPONSE_KEY_MSG,
    ERROR_TEXT_CITY,
    ERROR_TEXT_STATE,
)

logger = logging.getLogger(__name__)


class AttomEnrichmentService:
    """Service for enriching properties using ATTOM API"""
    
    def __init__(self, property_obj: Property, api_config: ApiConfiguration, user: Optional[Any] = None):
        self.property_obj = property_obj
        self.api_config = api_config
        self.user = user
    
    def enrich(self) -> Dict[str, Any]:
        """
        Enrich property using ATTOM API.
        
        Returns:
            Dict with 'success', 'message', 'fields_updated', and optionally 'error' and 'debug_info'
        """
        if not self.api_config or not self.api_config.attom_production_key:
            log_api_call(
                self.property_obj,
                API_NAME_ATTOM,
                False,
                ERROR_CREDENTIALS_NOT_CONFIGURED,
                self.user
            )
            return {
                'success': False,
                'error': f'{API_NAME_ATTOM} {ERROR_CREDENTIALS_NOT_CONFIGURED}'
            }
        
        # Build address for API call - refresh from database to ensure we have latest values
        self.property_obj.refresh_from_db()
        address = (self.property_obj.property_address or '').strip()
        city = (self.property_obj.property_address_city or '').strip()
        state = (self.property_obj.property_address_state or '').strip()
        
        # Debug: Log the actual values we're getting
        logger.info(f"Property {self.property_obj.id} - Address: '{address}' (len={len(address)}), City: '{city}' (len={len(city)}), State: '{state}' (len={len(state)})")  # type: ignore[attr-defined]
        
        # ATTOM API requires address, city, and state - all must be present and non-empty
        if not address:
            log_api_call(self.property_obj, API_NAME_ATTOM, False, 'Property address is missing', self.user)
            return {
                'success': False,
                'error': ERROR_ADDRESS_REQUIRED.format(api_name=API_NAME_ATTOM)
            }
        
        if not city:
            log_api_call(self.property_obj, API_NAME_ATTOM, False, 'Property city is missing', self.user)
            return {
                'success': False,
                'error': ERROR_CITY_REQUIRED.format(api_name=API_NAME_ATTOM)
            }
        
        if not state:
            log_api_call(self.property_obj, API_NAME_ATTOM, False, 'Property state is missing', self.user)
            return {
                'success': False,
                'error': ERROR_STATE_REQUIRED.format(api_name=API_NAME_ATTOM)
            }
        
        # Initialize request tracking variables
        request_url: Optional[str] = None
        params: Optional[Dict[str, str]] = None
        
        try:
            # Make API call to ATTOM
            headers = {
                HEADER_API_KEY: self.api_config.attom_production_key,
                HEADER_ACCEPT: HEADER_VALUE_JSON
            }
            
            # Ensure we have valid, non-empty values
            if not address or not city or not state:
                error_msg = f'Missing required fields - Address: {bool(address)}, City: {bool(city)}, State: {bool(state)}'
                logger.error(f"{API_NAME_ATTOM} validation failed: {error_msg}")
                log_api_call(self.property_obj, API_NAME_ATTOM, False, error_msg, self.user)
                return {
                    'success': False,
                    'error': f'Missing required address information. Address: {"✓" if address else "✗"}, City: {"✓" if city else "✗"}, State: {"✓" if state else "✗"}'
                }
            
            # Try format 1: address1 + address2 (city state zip combined)
            address2 = f"{city.strip()} {state.strip().upper()}".strip()
            params = {
                ATTOM_PARAM_ADDRESS1: address.strip(),
                ATTOM_PARAM_ADDRESS2: address2
            }
            
            logger.info(f"{API_NAME_ATTOM} Request - URL: {ATTOM_API_ENDPOINT}")
            logger.info(f"{API_NAME_ATTOM} Request - Format 1 (address1+address2): {params}")
            
            # Build full URL with query parameters for logging
            request_url = f"{ATTOM_API_ENDPOINT}?{urlencode(params)}"
            
            response = requests.get(ATTOM_API_ENDPOINT, headers=headers, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
            
            # If format 1 fails with CITY,STATE error, try format 2: separate city, state parameters
            if response.status_code == HTTP_STATUS_BAD_REQUEST:
                try:
                    error_text = response.text
                    if ERROR_TEXT_CITY in error_text and ERROR_TEXT_STATE in error_text:
                        logger.info("Trying format 2: address1 + separate city, state parameters")
                        params = {
                            ATTOM_PARAM_ADDRESS1: address.strip(),
                            ATTOM_PARAM_CITY: city.strip(),
                            ATTOM_PARAM_STATE: state.strip().upper()
                        }
                        # Update request URL for format 2
                        request_url = f"{ATTOM_API_ENDPOINT}?{urlencode(params)}"
                        response = requests.get(ATTOM_API_ENDPOINT, headers=headers, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
                except Exception:
                    pass  # Continue with original response
            
            # Store raw response for logging - format as JSON if possible
            try:
                raw_response_json = response.json()
                raw_response_text = json.dumps(raw_response_json, indent=2)
            except (json.JSONDecodeError, ValueError):
                raw_response_text = response.text
            
            logger.info(f"{API_NAME_ATTOM} Response - Status: {response.status_code}, Response: {response.text[:RESPONSE_TEXT_MAX_LENGTH]}")
            
            if response.status_code != HTTP_STATUS_OK:
                # Try to parse the error to provide better feedback
                try:
                    error_data = response.json()
                    error_detail = error_data.get(ERROR_RESPONSE_KEY_STATUS, {}).get(ERROR_RESPONSE_KEY_MSG, '') if isinstance(error_data, dict) else str(error_data)
                    error_msg = f'{API_NAME_ATTOM} error: {response.status_code} - {error_detail}'
                except (json.JSONDecodeError, ValueError):
                    error_msg = f'{API_NAME_ATTOM} error: {response.status_code} - {response.text[:ERROR_TEXT_MAX_LENGTH]}'
                
                # Log with raw response, request URL and params
                log_api_call(
                    self.property_obj,
                    API_NAME_ATTOM,
                    False,
                    error_msg,
                    self.user,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=params,
                    http_method='GET'
                )
                return {
                    'success': False,
                    'error': error_msg,
                    'debug_info': {
                        'params_sent': params,
                        'response_status': response.status_code,
                        'response_text': response.text[:RESPONSE_TEXT_MAX_LENGTH]
                    }
                }
            
            data = response.json()
            property_data: Dict[str, Any] = {}
            fields_updated: List[str] = []
            
            # Extract and map ATTOM API response to property fields
            if ATTOM_RESPONSE_PROPERTY_PATH in data:
                prop = data[ATTOM_RESPONSE_PROPERTY_PATH][0] if isinstance(data[ATTOM_RESPONSE_PROPERTY_PATH], list) else data[ATTOM_RESPONSE_PROPERTY_PATH]
                
                # Owner information
                owner_name = prop.get(ATTOM_RESPONSE_OWNER_NAME_PATH[0], {}).get(ATTOM_RESPONSE_OWNER_NAME_PATH[1])
                if owner_name:
                    old_value = self.property_obj.property_owner_name_attom
                    property_data['property_owner_name_attom'] = owner_name
                    if old_value != property_data['property_owner_name_attom']:
                        fields_updated.append('property_owner_name_attom')
                
                # Valuation
                valuation = prop.get(ATTOM_RESPONSE_VALUATION_PATH[0], {}).get(ATTOM_RESPONSE_VALUATION_PATH[1], {}).get(ATTOM_RESPONSE_VALUATION_PATH[2])
                if valuation:
                    old_value_attom: Any = self.property_obj.value_attom
                    valuation_float = float(valuation)
                    property_data['value_attom'] = str(valuation_float)
                    if old_value_attom is None or float(str(old_value_attom)) != valuation_float:
                        fields_updated.append('value_attom')
                
                # Foreclosure information
                auction_date = prop.get(ATTOM_RESPONSE_AUCTION_DATE_PATH[0], {}).get(ATTOM_RESPONSE_AUCTION_DATE_PATH[1])
                if auction_date:
                    try:
                        old_auction_date: Any = self.property_obj.auction_date_attom
                        parsed_date = pd.to_datetime(auction_date).date()
                        property_data['auction_date_attom'] = str(parsed_date)
                        if old_auction_date != parsed_date:
                            fields_updated.append('auction_date_attom')
                    except (ValueError, TypeError):
                        pass
                
                # Judgment
                judgment = prop.get(ATTOM_RESPONSE_JUDGMENT_PATH[0], {}).get(ATTOM_RESPONSE_JUDGMENT_PATH[1])
                if judgment:
                    try:
                        old_judgment_attom: Any = self.property_obj.judgment_attom
                        judgment_float = float(judgment)
                        property_data['judgment_attom'] = str(judgment_float)
                        if old_judgment_attom is None or float(str(old_judgment_attom)) != judgment_float:
                            fields_updated.append('judgment_attom')
                    except (ValueError, TypeError):
                        pass
            
            # Update property with new data
            if property_data:
                merge_property_data(self.property_obj, property_data, change_source='attom_api', changed_by=self.user)
                # Log with raw response, request URL and params
                log_api_call(
                    self.property_obj,
                    API_NAME_ATTOM,
                    True,
                    None,
                    self.user,
                    fields_updated=fields_updated,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=params,
                    http_method='GET'
                )
                return {
                    'success': True,
                    'message': MESSAGE_ENRICHMENT_SUCCESS.format(count=len(fields_updated)),
                    'fields_updated': fields_updated
                }
            else:
                # Log with raw response, request URL and params even when no data found
                log_api_call(
                    self.property_obj,
                    API_NAME_ATTOM,
                    True,
                    'No new data found',
                    self.user,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=params,
                    http_method='GET'
                )
                return {
                    'success': True,
                    'message': MESSAGE_NO_NEW_DATA
                }
                
        except requests.exceptions.RequestException as e:
            error_msg = f'Network error: {str(e)}'
            log_api_call(
                self.property_obj,
                API_NAME_ATTOM,
                False,
                error_msg,
                self.user,
                request_url=request_url,
                request_body=params,
                http_method='GET'
            )
            return {
                'success': False,
                'error': error_msg
            }
        except Exception as e:
            error_msg = f'Error processing {API_NAME_ATTOM} response: {str(e)}'
            log_api_call(
                self.property_obj,
                API_NAME_ATTOM,
                False,
                error_msg,
                self.user,
                request_url=request_url,
                request_body=params,
                http_method='GET'
            )
            return {
                'success': False,
                'error': error_msg
            }
