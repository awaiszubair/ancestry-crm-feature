"""
Service for Doxpop API enrichment operations.
"""
from typing import Optional, Dict, Any, List
import json
import logging
import requests
from requests.auth import HTTPBasicAuth
import pandas as pd
from urllib.parse import urlencode

from properties.models import Property
from platform_settings.models import ApiConfiguration
from properties.services.property_service import merge_property_data
from ..helper.enrichment_helper import log_api_call
from ..constants import (
    DOXPOP_API_ENDPOINT,
    API_NAME_DOXPOP,
    HEADER_AUTHORIZATION,
    HEADER_CONTENT_TYPE,
    HEADER_VALUE_JSON,
    AUTH_BASIC_PREFIX,
    HTTP_STATUS_OK,
    HTTP_STATUS_BAD_REQUEST,
    REQUEST_TIMEOUT_SECONDS,
    ERROR_TEXT_MAX_LENGTH,
    ERROR_CREDENTIALS_NOT_CONFIGURED,
    ERROR_CASE_NUMBER_REQUIRED,
    MESSAGE_ENRICHMENT_SUCCESS,
    MESSAGE_NO_NEW_DATA,
    DOXPOP_RESPONSE_CASE_PATH,
    DOXPOP_RESPONSE_AUCTION_DATE_PATH,
    DOXPOP_RESPONSE_JUDGMENT_PATH,
    DOXPOP_PARAM_CASE_NUMBER,
)

logger = logging.getLogger(__name__)


class DoxpopEnrichmentService:
    """Service for enriching properties using Doxpop API"""
    
    def __init__(self, property_obj: Property, api_config: ApiConfiguration, user: Optional[Any] = None):
        self.property_obj = property_obj
        self.api_config = api_config
        self.user = user
    
    def enrich(self) -> Dict[str, Any]:
        """
        Enrich property using Doxpop API.
        
        Returns:
            Dict with 'success', 'message', 'fields_updated', and optionally 'error'
        """
        if not self.api_config or not self.api_config.doxpop_username or not self.api_config.doxpop_password:
            log_api_call(
                self.property_obj,
                API_NAME_DOXPOP,
                False,
                ERROR_CREDENTIALS_NOT_CONFIGURED,
                self.user
            )
            return {
                'success': False,
                'error': f'{API_NAME_DOXPOP} {ERROR_CREDENTIALS_NOT_CONFIGURED}'
            }
        
        case_number = self.property_obj.case_cause_number or ''
        if not case_number:
            log_api_call(self.property_obj, API_NAME_DOXPOP, False, 'Case number is missing', self.user)
            return {
                'success': False,
                'error': ERROR_CASE_NUMBER_REQUIRED.format(api_name=API_NAME_DOXPOP)
            }
        
        # Initialize request tracking variables
        request_url: Optional[str] = None
        params: Optional[Dict[str, str]] = None
        
        try:
            # Make API call to Doxpop using HTTP Basic Auth
            # According to Doxpop documentation: https://sites.google.com/a/ontko.com/court-data-api/technical-documentation/request-reference
            # They require HTTP Basic Authentication over HTTPS
            auth = HTTPBasicAuth(self.api_config.doxpop_username, self.api_config.doxpop_password)
            headers = {
                HEADER_CONTENT_TYPE: HEADER_VALUE_JSON
            }
            params = {
                DOXPOP_PARAM_CASE_NUMBER: case_number
            }
            
            # Build full URL with query parameters for logging
            request_url = f"{DOXPOP_API_ENDPOINT}?{urlencode(params)}"
            
            # Log authentication details for debugging (without exposing password)
            logger.info(
                f"Doxpop API request - URL: {request_url}, "
                f"Username: {self.api_config.doxpop_username}, "
                f"Auth type: HTTPBasicAuth"
            )
            
            response = requests.get(
                DOXPOP_API_ENDPOINT, 
                auth=auth, 
                headers=headers, 
                params=params, 
                timeout=REQUEST_TIMEOUT_SECONDS
            )
            
            # Log response details for debugging
            logger.info(
                f"Doxpop API response - Status: {response.status_code}, "
                f"Headers: {dict(response.headers)}, "
                f"Response preview: {response.text[:200]}"
            )
            
            # Store raw response for logging
            try:
                raw_response_json = response.json()
                raw_response_text = json.dumps(raw_response_json, indent=2)
            except (json.JSONDecodeError, ValueError):
                raw_response_text = response.text
            
            if response.status_code != HTTP_STATUS_OK:
                # Provide more detailed error messages based on status code
                if response.status_code == 401:
                    error_msg = f'{API_NAME_DOXPOP} error: 401 Unauthorized - Invalid credentials. Please check your Username and Password.'
                elif response.status_code == 403:
                    error_msg = f'{API_NAME_DOXPOP} error: 403 Forbidden - Credentials authenticated but do not have permission for this endpoint/resource. Your account may need additional permissions or subscription level. Response: {response.text[:ERROR_TEXT_MAX_LENGTH]}'
                else:
                    error_msg = f'{API_NAME_DOXPOP} error: {response.status_code} - {response.text[:ERROR_TEXT_MAX_LENGTH]}'
                
                logger.error(
                    f"Doxpop API error - Status: {response.status_code}, "
                    f"URL: {request_url}, "
                    f"Response: {response.text[:500]}"
                )
                
                log_api_call(
                    self.property_obj,
                    API_NAME_DOXPOP,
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
                    'error': error_msg
                }
            
            data = response.json()
            property_data: Dict[str, Any] = {}
            fields_updated: List[str] = []
            
            # Extract and map Doxpop API response
            cases: List[Dict[str, Any]] = []
            if isinstance(data, list):
                cases = data
            elif isinstance(data, dict):
                # Check if it's a single case object
                if DOXPOP_RESPONSE_CASE_PATH in data:
                    cases = [data[DOXPOP_RESPONSE_CASE_PATH]]
                # Check if it's a collection wrapper
                elif 'cases' in data:
                    cases = data['cases'] if isinstance(data['cases'], list) else [data['cases']]
                elif 'actors_cases' in data:
                    cases = data['actors_cases'] if isinstance(data['actors_cases'], list) else [data['actors_cases']]
                # If data itself looks like a case object, treat it as single case
                elif DOXPOP_RESPONSE_AUCTION_DATE_PATH in data or DOXPOP_RESPONSE_JUDGMENT_PATH in data:
                    cases = [data]
            
            # If we get an empty response (no cases), treat it as an error
            if not cases or len(cases) == 0:
                error_msg = f'{API_NAME_DOXPOP} error: Empty response - no cases found'
                log_api_call(
                    self.property_obj,
                    API_NAME_DOXPOP,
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
                    'error': error_msg
                }
            
            # Process the first matching case (or all cases if multiple)
            for case in cases:
                if case.get(DOXPOP_RESPONSE_AUCTION_DATE_PATH):
                    try:
                        old_value = self.property_obj.auction_date_doxpop
                        auction_date = pd.to_datetime(case[DOXPOP_RESPONSE_AUCTION_DATE_PATH]).date()
                        property_data['auction_date_doxpop'] = auction_date
                        if old_value != auction_date:
                            fields_updated.append('auction_date_doxpop')
                    except (ValueError, TypeError):
                        pass
                
                if case.get(DOXPOP_RESPONSE_JUDGMENT_PATH):
                    try:
                        old_judgment_doxpop: Any = self.property_obj.judgment_doxpop
                        judgment_float = float(case[DOXPOP_RESPONSE_JUDGMENT_PATH])
                        property_data['judgment_doxpop'] = str(judgment_float)
                        if old_judgment_doxpop is None or float(str(old_judgment_doxpop)) != judgment_float:
                            fields_updated.append('judgment_doxpop')
                    except (ValueError, TypeError):
                        pass
                
                # Break after first case if we found auction date or judgment
                if 'auction_date_doxpop' in property_data or 'judgment_doxpop' in property_data:
                    break
            
            if property_data:
                merge_property_data(self.property_obj, property_data, change_source='doxpop_api', changed_by=self.user)
                log_api_call(
                    self.property_obj,
                    API_NAME_DOXPOP,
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
                log_api_call(
                    self.property_obj,
                    API_NAME_DOXPOP,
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
                API_NAME_DOXPOP,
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
            error_msg = f'Error processing {API_NAME_DOXPOP} response: {str(e)}'
            log_api_call(
                self.property_obj,
                API_NAME_DOXPOP,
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
