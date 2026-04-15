"""
Service for Enformion API enrichment operations.
"""
from typing import Optional, Dict, Any, List
import json
import logging
import requests

from properties.models import Property
from platform_settings.models import ApiConfiguration
from heirs.models import Heir
from ..helper.enrichment_helper import log_api_call
from ..helper.ai_helper import generate_obituary_summary
from ..helper.name_helper import parse_owner_name, calculate_fractional_ownership
from ..constants import (
    ENFORMION_CONTACT_ENRICH_ENDPOINT,
    ENFORMION_HEADER_GALAXY_AP_NAME,
    ENFORMION_HEADER_GALAXY_AP_PASSWORD,
    ENFORMION_HEADER_GALAXY_SEARCH_TYPE,
    ENFORMION_SEARCH_TYPE_CONTACT_ENRICH,
    API_NAME_ENFORMION,
    HEADER_ACCEPT,
    HEADER_CONTENT_TYPE,
    HEADER_VALUE_JSON,
    HTTP_STATUS_OK,
    HTTP_STATUS_BAD_REQUEST,
    REQUEST_TIMEOUT_SECONDS,
    ERROR_TEXT_MAX_LENGTH,
    ERROR_CREDENTIALS_NOT_CONFIGURED,
    ERROR_OWNER_NAME_REQUIRED,
    MESSAGE_ENRICHMENT_SUCCESS,
    MESSAGE_NO_NEW_DATA,
    MAX_RELATIVES_TO_PROCESS,
)

logger = logging.getLogger(__name__)


class EnformionEnrichmentService:
    """Service for enriching properties using Enformion API"""
    
    def __init__(self, property_obj: Property, api_config: ApiConfiguration, user: Optional[Any] = None):
        self.property_obj = property_obj
        self.api_config = api_config
        self.user = user
    
    def enrich(self) -> Dict[str, Any]:
        """
        Enrich property using Enformion Contact Enrich API.
        
        Returns:
            Dict with 'success', 'message', 'fields_updated', and optionally 'error'
        """
        if not self.api_config or not self.api_config.enformion_username or not self.api_config.enformion_password:
            log_api_call(
                self.property_obj,
                API_NAME_ENFORMION,
                False,
                ERROR_CREDENTIALS_NOT_CONFIGURED,
                self.user
            )
            return {
                'success': False,
                'error': f'{API_NAME_ENFORMION} {ERROR_CREDENTIALS_NOT_CONFIGURED}'
            }
        
        owner_name = self.property_obj.property_owner_name_attom or self.property_obj.property_owner_name_re_api or ''
        if not owner_name:
            log_api_call(self.property_obj, API_NAME_ENFORMION, False, 'Owner name is missing', self.user)
            return {
                'success': False,
                'error': ERROR_OWNER_NAME_REQUIRED.format(api_name=API_NAME_ENFORMION)
            }
        
        # Initialize request tracking variables
        request_url: Optional[str] = None
        request_body: Optional[Dict[str, Any]] = None
        
        try:
            # Parse owner name into components
            name_parts = parse_owner_name(owner_name)
            
            # Build address components
            address_line1 = self.property_obj.property_address or ''
            address_line2 = ''
            if self.property_obj.property_address_city and self.property_obj.property_address_state:
                address_line2 = f"{self.property_obj.property_address_city}, {self.property_obj.property_address_state}"
            elif self.property_obj.property_address_city:
                address_line2 = self.property_obj.property_address_city
            elif self.property_obj.property_address_state:
                address_line2 = self.property_obj.property_address_state
            
            # Build JSON request body for Contact Enrich API
            request_body = {
                'FirstName': name_parts['first'],
                'LastName': name_parts['last'],
            }
            
            if name_parts['middle']:
                request_body['MiddleName'] = name_parts['middle']
            
            if address_line1:
                request_body['Address'] = {
                    'addressLine1': address_line1
                }
                if address_line2:
                    request_body['Address']['addressLine2'] = address_line2
            
            # Make API call to Enformion Contact Enrich endpoint (POST)
            headers = {
                HEADER_ACCEPT: HEADER_VALUE_JSON,
                HEADER_CONTENT_TYPE: HEADER_VALUE_JSON,
                ENFORMION_HEADER_GALAXY_AP_NAME: self.api_config.enformion_username,
                ENFORMION_HEADER_GALAXY_AP_PASSWORD: self.api_config.enformion_password,
                ENFORMION_HEADER_GALAXY_SEARCH_TYPE: ENFORMION_SEARCH_TYPE_CONTACT_ENRICH
            }
            
            request_url = ENFORMION_CONTACT_ENRICH_ENDPOINT
            
            response = requests.post(
                ENFORMION_CONTACT_ENRICH_ENDPOINT,
                headers=headers,
                json=request_body,
                timeout=REQUEST_TIMEOUT_SECONDS
            )
            
            # Store raw response for logging
            try:
                raw_response_json = response.json()
                raw_response_text = json.dumps(raw_response_json, indent=2)
            except (json.JSONDecodeError, ValueError):
                raw_response_text = response.text
            
            if response.status_code != HTTP_STATUS_OK:
                error_msg = f'{API_NAME_ENFORMION} error: {response.status_code} - {response.text[:ERROR_TEXT_MAX_LENGTH]}'
                log_api_call(
                    self.property_obj,
                    API_NAME_ENFORMION,
                    False,
                    error_msg,
                    self.user,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=request_body,
                    http_method='POST'
                )
                return {
                    'success': False,
                    'error': error_msg
                }
            
            data = response.json()
            relatives_created: List[Dict[str, Any]] = []
            relatives_data: List[Dict[str, Any]] = []
            
            # Extract relatives from response
            relatives_list: List[Dict[str, Any]] = []
            if isinstance(data, dict):
                if 'Relatives' in data and isinstance(data['Relatives'], list):
                    relatives_list = data['Relatives']
                elif 'relatives' in data and isinstance(data['relatives'], list):
                    relatives_list = data['relatives']
                elif 'data' in data and isinstance(data['data'], dict):
                    if 'Relatives' in data['data']:
                        relatives_list = data['data']['Relatives'] if isinstance(data['data']['Relatives'], list) else []
                    elif 'relatives' in data['data']:
                        relatives_list = data['data']['relatives'] if isinstance(data['data']['relatives'], list) else []
            elif isinstance(data, list):
                relatives_list = data
            
            # Process top 5 relatives
            for idx, relative in enumerate(relatives_list[:MAX_RELATIVES_TO_PROCESS], 1):
                relative_name = relative.get('Name') or relative.get('name') or relative.get('FullName') or relative.get('fullName') or ''
                if not relative_name:
                    continue
                
                # Extract contact information
                phone = relative.get('Phone') or relative.get('phone') or relative.get('PhoneNumber') or relative.get('phoneNumber') or ''
                email = relative.get('Email') or relative.get('email') or relative.get('EmailAddress') or relative.get('emailAddress') or ''
                
                # Extract address
                address = ''
                if 'Address' in relative:
                    addr = relative['Address']
                    if isinstance(addr, dict):
                        addr_parts = []
                        if addr.get('addressLine1') or addr.get('AddressLine1'):
                            line1 = addr.get('addressLine1') or addr.get('AddressLine1')
                            if line1:
                                addr_parts.append(str(line1))
                        if addr.get('addressLine2') or addr.get('AddressLine2'):
                            line2 = addr.get('addressLine2') or addr.get('AddressLine2')
                            if line2:
                                addr_parts.append(str(line2))
                        if addr.get('City') or addr.get('city'):
                            city = addr.get('City') or addr.get('city')
                            if city:
                                state = addr.get('State') or addr.get('state') or ''
                                if state:
                                    addr_parts.append(f"{city}, {state}")
                                else:
                                    addr_parts.append(str(city))
                        address = ', '.join(addr_parts)
                elif 'address' in relative:
                    address = relative['address'] if isinstance(relative['address'], str) else ''
                
                # Extract relationship
                relationship = relative.get('Relationship') or relative.get('relationship') or relative.get('Relation') or relative.get('relation') or ''
                relationship_type: Optional[str] = None
                relationship_label = relationship
                
                # Map relationship to our choices
                if relationship:
                    rel_lower = relationship.lower()
                    if 'spouse' in rel_lower or 'wife' in rel_lower or 'husband' in rel_lower:
                        if 'wife' in rel_lower:
                            relationship_type = 'wife'
                        elif 'husband' in rel_lower:
                            relationship_type = 'husband'
                        else:
                            relationship_type = 'spouse'
                    elif 'child' in rel_lower or 'son' in rel_lower or 'daughter' in rel_lower:
                        relationship_type = 'child'
                    elif 'parent' in rel_lower or 'father' in rel_lower or 'mother' in rel_lower:
                        relationship_type = 'parent'
                    elif 'sibling' in rel_lower or 'brother' in rel_lower or 'sister' in rel_lower:
                        relationship_type = 'sibling'
                    else:
                        relationship_type = 'other'
                
                # Store relative data for obituary summary
                relatives_data.append({
                    'name': relative_name,
                    'phone': phone,
                    'email': email,
                    'address': address,
                    'relationship': relationship
                })
                
                # Create or update Heir object
                heir, created = Heir.objects.get_or_create(
                    property=self.property_obj,
                    name=relative_name,
                    defaults={
                        'relationship': relationship_type,
                        'relationship_label': relationship_label,
                        'phone': phone,
                        'address': address,
                        'notes': f"Source: Enformion API. Email: {email}" if email else "Source: Enformion API"
                    }
                )
                
                if not created:
                    # Update existing heir with new contact info
                    if phone and not heir.phone:
                        heir.phone = phone
                    if address and not heir.address:
                        heir.address = address
                    if relationship_type and not heir.relationship:
                        heir.relationship = relationship_type
                    if relationship_label and not heir.relationship_label:
                        heir.relationship_label = relationship_label
                    heir.save()
                
                relatives_created.append({
                    'id': heir.id,  # type: ignore[attr-defined]
                    'name': heir.name,
                    'created': created
                })
            
            # Generate obituary summary using AI
            obituary_summary: Optional[str] = None
            if relatives_data and (self.api_config.anthropic_api_key or self.api_config.openai_api_key):
                try:
                    obituary_summary = generate_obituary_summary(self.property_obj, relatives_data, self.api_config)
                    if obituary_summary:
                        self.property_obj.obituary_summary = obituary_summary
                        self.property_obj.save(update_fields=['obituary_summary'])
                except Exception as e:
                    logger.error(f"Error generating obituary summary: {str(e)}")
            
            # Calculate fractional ownership
            try:
                calculate_fractional_ownership(self.property_obj, relatives_data)
                self.property_obj.save()
            except Exception as e:
                logger.error(f"Error calculating fractional ownership: {str(e)}")
            
            fields_updated: List[str] = []
            if relatives_created:
                fields_updated.append(f"{len(relatives_created)} heir(s) created/updated")
            if obituary_summary:
                fields_updated.append('obituary_summary')
            
            if relatives_created or obituary_summary:
                log_api_call(
                    self.property_obj,
                    API_NAME_ENFORMION,
                    True,
                    None,
                    self.user,
                    fields_updated=fields_updated,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=request_body,
                    http_method='POST'
                )
                return {
                    'success': True,
                    'message': MESSAGE_ENRICHMENT_SUCCESS.format(count=len(fields_updated)),
                    'fields_updated': fields_updated,
                    'heirs_created': len([r for r in relatives_created if r['created']]),
                    'heirs_updated': len([r for r in relatives_created if not r['created']]),
                    'obituary_summary_generated': obituary_summary is not None
                }
            else:
                log_api_call(
                    self.property_obj,
                    API_NAME_ENFORMION,
                    True,
                    'No new data found',
                    self.user,
                    raw_response=raw_response_text,
                    request_url=request_url,
                    request_body=request_body,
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
                API_NAME_ENFORMION,
                False,
                error_msg,
                self.user,
                request_url=request_url,
                request_body=request_body,
                http_method='POST'
            )
            return {
                'success': False,
                'error': error_msg
            }
        except Exception as e:
            error_msg = f'Error processing {API_NAME_ENFORMION} response: {str(e)}'
            log_api_call(
                self.property_obj,
                API_NAME_ENFORMION,
                False,
                error_msg,
                self.user,
                request_url=request_url,
                request_body=request_body,
                http_method='POST'
            )
            return {
                'success': False,
                'error': error_msg
            }
