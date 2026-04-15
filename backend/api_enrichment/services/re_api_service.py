"""
Service for RE API (RealEstateAPI.com) enrichment operations.
"""
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone
import json
import logging
import requests
import pandas as pd

from properties.models import Property
from platform_settings.models import ApiConfiguration
from properties.services.property_service import merge_property_data
from ..helper.enrichment_helper import log_api_call
from ..constants import (
    RE_API_ENDPOINT,
    API_NAME_RE_API,
    HEADER_X_API_KEY,
    HEADER_VALUE_JSON,
    HTTP_STATUS_OK,
    HTTP_STATUS_BAD_REQUEST,
    REQUEST_TIMEOUT_SECONDS,
    ERROR_TEXT_MAX_LENGTH,
    RESPONSE_TEXT_MAX_LENGTH,
    ERROR_CREDENTIALS_NOT_CONFIGURED,
    ERROR_ADDRESS_REQUIRED,
    MESSAGE_ENRICHMENT_SUCCESS,
    MESSAGE_NO_NEW_DATA,
)

logger = logging.getLogger(__name__)


class ReApiEnrichmentService:
    """Service for enriching properties using RE API (RealEstateAPI.com)"""
    
    def __init__(self, property_obj: Property, api_config: ApiConfiguration, user: Optional[Any] = None):
        self.property_obj = property_obj
        self.api_config = api_config
        self.user = user
    
    def enrich(self) -> Dict[str, Any]:
        """
        Enrich property using RE API.
        
        Returns:
            Dict with 'success', 'message', 'fields_updated', and optionally 'error' and 'debug_info'
        """
        if not self.api_config or not self.api_config.reapi_x_api_key:
            log_api_call(
                self.property_obj,
                API_NAME_RE_API,
                False,
                ERROR_CREDENTIALS_NOT_CONFIGURED,
                self.user
            )
            return {
                'success': False,
                'error': f'{API_NAME_RE_API} {ERROR_CREDENTIALS_NOT_CONFIGURED}'
            }
        
        address = self.property_obj.property_address or ''
        if not address:
            log_api_call(self.property_obj, API_NAME_RE_API, False, 'Property address is missing', self.user)
            return {
                'success': False,
                'error': ERROR_ADDRESS_REQUIRED.format(api_name=API_NAME_RE_API)
            }
        
        # Initialize request tracking variables
        request_url: Optional[str] = None
        payload: Optional[Dict[str, Any]] = None
        
        try:
            # Make API call to RealEstateAPI.com Property Detail API (POST request)
            headers = {
                'accept': HEADER_VALUE_JSON,
                'content-type': HEADER_VALUE_JSON,
                HEADER_X_API_KEY: self.api_config.reapi_x_api_key
            }
            
            # Build request payload
            payload = {
                'exact_match': True,
                'comps': False
            }
            
            # Try to parse address into components (house number and street)
            address_parts = address.strip().split(None, 1)
            if len(address_parts) >= 2:
                house = address_parts[0]
                street = address_parts[1]
                payload['house'] = house
                payload['street'] = street
            else:
                payload['address'] = address
            
            # Add address components if available
            city = self.property_obj.property_address_city or ''
            state = self.property_obj.property_address_state or ''
            
            if city:
                payload['city'] = city.strip()
            if state:
                payload['state'] = state.strip().upper()
            
            request_url = RE_API_ENDPOINT
            
            response = requests.post(RE_API_ENDPOINT, headers=headers, json=payload, timeout=REQUEST_TIMEOUT_SECONDS)
            
            # Store raw response for logging
            try:
                raw_response_json = response.json()
                raw_response_text = json.dumps(raw_response_json, indent=2)
            except (json.JSONDecodeError, ValueError):
                raw_response_text = response.text
            
            logger.info(f"{API_NAME_RE_API} Response - Status: {response.status_code}, Response: {response.text[:RESPONSE_TEXT_MAX_LENGTH]}")
            
            if response.status_code != HTTP_STATUS_OK:
                try:
                    error_data = response.json()
                    error_msg = f'{API_NAME_RE_API} error: {response.status_code} - {str(error_data)[:ERROR_TEXT_MAX_LENGTH]}'
                except (json.JSONDecodeError, ValueError):
                    error_msg = f'{API_NAME_RE_API} error: {response.status_code} - {response.text[:ERROR_TEXT_MAX_LENGTH]}'
                
                log_api_call(
                    self.property_obj,
                    API_NAME_RE_API,
                    False,
                    error_msg,
                    self.user,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=payload,
                    http_method='POST'
                )
                return {
                    'success': False,
                    'error': error_msg,
                    'debug_info': {
                        'payload_sent': payload,
                        'response_status': response.status_code,
                        'response_text': response.text[:RESPONSE_TEXT_MAX_LENGTH]
                    }
                }
            
            response_data = response.json()
            
            # Check statusCode in response body - if not 200, treat as error
            if isinstance(response_data, dict) and 'statusCode' in response_data:
                status_code = response_data.get('statusCode')
                if status_code != 200:
                    error_msg = f'{API_NAME_RE_API} error: statusCode {status_code} in response body'
                    log_api_call(
                        self.property_obj,
                        API_NAME_RE_API,
                        False,
                        error_msg,
                        self.user,
                        raw_response=raw_response_text,
                        request_url=request_url,
                        request_body=payload,
                        http_method='POST'
                    )
                    return {
                        'success': False,
                        'error': error_msg,
                        'debug_info': {
                            'payload_sent': payload,
                            'response_status': response.status_code,
                            'status_code_in_body': status_code,
                            'response_text': response.text[:RESPONSE_TEXT_MAX_LENGTH]
                        }
                    }
            
            property_data: Dict[str, Any] = {}
            fields_updated: List[str] = []
            
            # Extract and map RealEstateAPI.com Property Detail API response
            if isinstance(response_data, dict) and 'data' in response_data:
                data = response_data['data']
                
                # Extract owner information
                owner_info = data.get('ownerInfo')
                if owner_info:
                    if isinstance(owner_info, list) and len(owner_info) > 0:
                        owner_info = owner_info[0]
                    
                    if isinstance(owner_info, dict):
                        owner_name = (owner_info.get('name') or 
                                     owner_info.get('ownerName') or 
                                     owner_info.get('fullName') or
                                     owner_info.get('owner'))
                        if owner_name:
                            old_value = self.property_obj.property_owner_name_re_api
                            property_data['property_owner_name_re_api'] = str(owner_name)
                            if old_value != property_data['property_owner_name_re_api']:
                                fields_updated.append('property_owner_name_re_api')
                
                # Extract property value
                estimated_value = data.get('estimatedValue')
                if estimated_value is not None:
                    try:
                        old_value_re_api: Any = self.property_obj.value_re_api
                        value_float = float(estimated_value)
                        property_data['value_re_api'] = str(value_float)
                        if old_value_re_api is None or float(str(old_value_re_api)) != value_float:
                            fields_updated.append('value_re_api')
                    except (ValueError, TypeError):
                        pass
                
                # Extract estimated equity
                estimated_equity = data.get('estimatedEquity')
                if estimated_equity is not None:
                    try:
                        old_equity_re_api: Any = self.property_obj.estimated_equity_re_api
                        equity_float = float(estimated_equity)
                        property_data['estimated_equity_re_api'] = str(equity_float)
                        if old_equity_re_api is None or float(str(old_equity_re_api)) != equity_float:
                            fields_updated.append('estimated_equity_re_api')
                    except (ValueError, TypeError):
                        pass
                
                # Extract foreclosureInfo data - find entry with future auctionDate
                foreclosure_info = data.get('foreclosureInfo', [])
                judgment_amount_from_foreclosure: Optional[float] = None
                if isinstance(foreclosure_info, list) and len(foreclosure_info) > 0:
                    today = datetime.now(timezone.utc).date()
                    
                    # Find the entry with the earliest future auctionDate
                    future_foreclosure: Optional[Dict[str, Any]] = None
                    for foreclosure in foreclosure_info:
                        if isinstance(foreclosure, dict):
                            auction_date_str = foreclosure.get('auctionDate')
                            if auction_date_str:
                                try:
                                    auction_date = pd.to_datetime(auction_date_str).date()
                                    if auction_date >= today:
                                        if future_foreclosure is None:
                                            future_foreclosure = foreclosure
                                        else:
                                            future_auction_date_str = future_foreclosure.get('auctionDate')
                                            if future_auction_date_str:
                                                future_auction_date = pd.to_datetime(future_auction_date_str).date()
                                                if auction_date < future_auction_date:
                                                    future_foreclosure = foreclosure
                                except (ValueError, TypeError):
                                    pass
                    
                    # Extract data from the future foreclosure entry
                    if future_foreclosure:
                        # Extract auctionDate
                        auction_date_str = future_foreclosure.get('auctionDate')
                        if auction_date_str:
                            try:
                                old_auction_date = self.property_obj.auction_date_re_api
                                auction_date = pd.to_datetime(auction_date_str).date()
                                property_data['auction_date_re_api'] = auction_date
                                if old_auction_date != auction_date:
                                    fields_updated.append('auction_date_re_api')
                            except (ValueError, TypeError):
                                pass
                        
                        # Extract judgmentDate
                        judgment_date_str = future_foreclosure.get('judgmentDate')
                        if judgment_date_str:
                            try:
                                old_judgment_date = self.property_obj.judgment_date_re_api
                                judgment_date = pd.to_datetime(judgment_date_str).date()
                                property_data['judgment_date_re_api'] = judgment_date
                                if old_judgment_date != judgment_date:
                                    fields_updated.append('judgment_date_re_api')
                            except (ValueError, TypeError):
                                pass
                        
                        # Extract judgmentAmount
                        if 'judgmentAmount' in future_foreclosure:
                            judgment_amount = future_foreclosure.get('judgmentAmount')
                            if judgment_amount is not None:
                                if isinstance(judgment_amount, str):
                                    judgment_amount = judgment_amount.strip()
                                    if judgment_amount != '':
                                        try:
                                            judgment_amount_from_foreclosure = float(judgment_amount)
                                        except (ValueError, TypeError):
                                            pass
                                else:
                                    try:
                                        judgment_amount_from_foreclosure = float(judgment_amount)
                                    except (ValueError, TypeError):
                                        pass
                
                # Extract judgment/lien information
                # Priority: 1) foreclosureInfo.judgmentAmount, 2) openMortgageBalance, 3) currentMortgages total
                if judgment_amount_from_foreclosure is not None:
                    try:
                        old_judgment_re_api_1: Any = self.property_obj.judgment_re_api
                        property_data['judgment_re_api'] = str(judgment_amount_from_foreclosure)
                        if old_judgment_re_api_1 is None:
                            fields_updated.append('judgment_re_api')
                        else:
                            old_value_float = float(str(old_judgment_re_api_1))
                            if old_value_float != judgment_amount_from_foreclosure:
                                fields_updated.append('judgment_re_api')
                    except (ValueError, TypeError):
                        pass
                else:
                    # Fall back to openMortgageBalance
                    open_mortgage_balance = data.get('openMortgageBalance')
                    if open_mortgage_balance is not None:
                        try:
                            old_judgment_re_api_2: Any = self.property_obj.judgment_re_api
                            judgment_float = float(open_mortgage_balance)
                            property_data['judgment_re_api'] = str(judgment_float)
                            if old_judgment_re_api_2 is None or float(str(old_judgment_re_api_2)) != judgment_float:
                                fields_updated.append('judgment_re_api')
                        except (ValueError, TypeError):
                            pass
                    
                    # Also check currentMortgages array
                    if open_mortgage_balance is None or open_mortgage_balance == 0:
                        current_mortgages = data.get('currentMortgages', [])
                        if isinstance(current_mortgages, list) and len(current_mortgages) > 0:
                            total_balance = 0.0
                            for mortgage in current_mortgages:
                                if isinstance(mortgage, dict):
                                    balance = mortgage.get('balance') or mortgage.get('amount') or mortgage.get('principal') or mortgage.get('unpaidBalance')
                                    if balance:
                                        try:
                                            total_balance += float(balance)
                                        except (ValueError, TypeError):
                                            pass
                            if total_balance > 0:
                                try:
                                    old_judgment_re_api_3: Any = self.property_obj.judgment_re_api
                                    property_data['judgment_re_api'] = str(total_balance)
                                    if old_judgment_re_api_3 is None or float(str(old_judgment_re_api_3)) != total_balance:
                                        fields_updated.append('judgment_re_api')
                                except (ValueError, TypeError):
                                    pass
            
            if property_data:
                merge_property_data(self.property_obj, property_data, change_source='reapi', changed_by=self.user)
                log_api_call(
                    self.property_obj,
                    API_NAME_RE_API,
                    True,
                    None,
                    self.user,
                    fields_updated=fields_updated,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=payload,
                    http_method='POST'
                )
                return {
                    'success': True,
                    'message': MESSAGE_ENRICHMENT_SUCCESS.format(count=len(fields_updated)),
                    'fields_updated': fields_updated
                }
            else:
                log_api_call(
                    self.property_obj,
                    API_NAME_RE_API,
                    True,
                    'No new data found',
                    self.user,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=payload,
                    http_method='POST'
                )
                return {
                    'success': True,
                    'message': MESSAGE_NO_NEW_DATA
                }
                
        except requests.exceptions.RequestException as e:
            error_msg = f'Network error: {str(e)}'
            log_api_call(
                self.property_obj,
                API_NAME_RE_API,
                False,
                error_msg,
                self.user,
                request_url=request_url,
                request_body=payload,
                http_method='POST'
            )
            return {
                'success': False,
                'error': error_msg
            }
        except Exception as e:
            error_msg = f'Error processing {API_NAME_RE_API} response: {str(e)}'
            log_api_call(
                self.property_obj,
                API_NAME_RE_API,
                False,
                error_msg,
                self.user,
                request_url=request_url,
                request_body=payload,
                http_method='POST'
            )
            return {
                'success': False,
                'error': error_msg
            }
