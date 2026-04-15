from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework.permissions import IsAuthenticated
from typing import List, Any, Dict
import json
import logging
import requests
import pandas as pd

from properties.models import Property
from platform_settings.models import ApiConfiguration
from .helper.request_helper import get_user_from_request
from .services.attom_service import AttomEnrichmentService
from .services.re_api_service import ReApiEnrichmentService
from .services.doxpop_service import DoxpopEnrichmentService
from .services.enformion_service import EnformionEnrichmentService
from .constants import (
    ATTOM_PREFORECLOSURE_ENDPOINT,
    API_NAME_ATTOM,
    HEADER_API_KEY,
    HEADER_ACCEPT,
    HEADER_VALUE_JSON,
    HTTP_STATUS_OK,
    HTTP_STATUS_BAD_REQUEST,
    HTTP_STATUS_NOT_FOUND,
    HTTP_STATUS_INTERNAL_SERVER_ERROR,
    REQUEST_TIMEOUT_SECONDS,
    ERROR_TEXT_MAX_LENGTH,
    ERROR_CREDENTIALS_NOT_CONFIGURED,
    ERROR_PROPERTY_NOT_FOUND,
    ERROR_RESPONSE_KEY_STATUS,
    ERROR_RESPONSE_KEY_MSG,
)

logger = logging.getLogger(__name__)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def enrich_property_attom(request: Request, property_id: int) -> Response:
    """Manually trigger ATTOM API enrichment for a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        api_config = ApiConfiguration.objects.first()
        if not api_config:
            return Response({
                'success': False,
                'error': ERROR_CREDENTIALS_NOT_CONFIGURED
            }, status=HTTP_STATUS_BAD_REQUEST)
        user = get_user_from_request(request)
        
        service = AttomEnrichmentService(property_obj, api_config, user)
        result = service.enrich()
        
        if result.get('success'):
            status_code = HTTP_STATUS_OK
            if 'debug_info' in result:
                status_code = HTTP_STATUS_BAD_REQUEST
            return Response(result, status=status_code)
        else:
            return Response(result, status=HTTP_STATUS_BAD_REQUEST)
            
    except Property.DoesNotExist:
        return Response({
            'success': False,
            'error': ERROR_PROPERTY_NOT_FOUND
        }, status=HTTP_STATUS_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def enrich_property_reapi(request: Request, property_id: int) -> Response:
    """Manually trigger RE API enrichment for a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        api_config = ApiConfiguration.objects.first()
        if not api_config:
            return Response({
                'success': False,
                'error': ERROR_CREDENTIALS_NOT_CONFIGURED
            }, status=HTTP_STATUS_BAD_REQUEST)
        user = get_user_from_request(request)
        
        service = ReApiEnrichmentService(property_obj, api_config, user)
        result = service.enrich()
        
        if result.get('success'):
            status_code = HTTP_STATUS_OK
            if 'debug_info' in result:
                status_code = HTTP_STATUS_BAD_REQUEST
            return Response(result, status=status_code)
        else:
            return Response(result, status=HTTP_STATUS_BAD_REQUEST)
            
    except Property.DoesNotExist:
        return Response({
            'success': False,
            'error': ERROR_PROPERTY_NOT_FOUND
        }, status=HTTP_STATUS_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def enrich_property_doxpop(request: Request, property_id: int) -> Response:
    """Manually trigger Doxpop API enrichment for a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        api_config = ApiConfiguration.objects.first()
        if not api_config:
            return Response({
                'success': False,
                'error': ERROR_CREDENTIALS_NOT_CONFIGURED
            }, status=HTTP_STATUS_BAD_REQUEST)
        user = get_user_from_request(request)
        
        service = DoxpopEnrichmentService(property_obj, api_config, user)
        result = service.enrich()
        
        if result.get('success'):
            return Response(result, status=HTTP_STATUS_OK)
        else:
            return Response(result, status=HTTP_STATUS_BAD_REQUEST)
            
    except Property.DoesNotExist:
        return Response({
            'success': False,
            'error': ERROR_PROPERTY_NOT_FOUND
        }, status=HTTP_STATUS_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def enrich_property_enformion(request: Request, property_id: int) -> Response:
    """Manually trigger Enformion Contact Enrich API enrichment for a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        api_config = ApiConfiguration.objects.first()
        if not api_config:
            return Response({
                'success': False,
                'error': ERROR_CREDENTIALS_NOT_CONFIGURED
            }, status=HTTP_STATUS_BAD_REQUEST)
        user = get_user_from_request(request)
        
        service = EnformionEnrichmentService(property_obj, api_config, user)
        result = service.enrich()
        
        if result.get('success'):
            return Response(result, status=HTTP_STATUS_OK)
        else:
            return Response(result, status=HTTP_STATUS_BAD_REQUEST)
            
    except Property.DoesNotExist:
        return Response({
            'success': False,
            'error': ERROR_PROPERTY_NOT_FOUND
        }, status=HTTP_STATUS_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def fetch_attom_preforeclosure(request: Request) -> Response:
    """Fetch preforeclosure properties from Attom API"""
    try:
        api_config = ApiConfiguration.objects.first()
        
        if not api_config or not api_config.attom_production_key:
            return Response({
                'success': False,
                'error': f'{API_NAME_ATTOM} {ERROR_CREDENTIALS_NOT_CONFIGURED}'
            }, status=HTTP_STATUS_BAD_REQUEST)
        
        # Get parameters from request
        state = request.data.get('state', '').strip()
        county = request.data.get('county', '').strip()
        city = request.data.get('city', '').strip()
        zip_code = request.data.get('zip_code', '').strip()
        limit = request.data.get('limit', 100)
        
        # Build request parameters
        headers = {
            HEADER_API_KEY: api_config.attom_production_key,
            HEADER_ACCEPT: HEADER_VALUE_JSON
        }
        
        params: Dict[str, Any] = {}
        if state:
            params['state'] = state.upper()
        if county:
            params['county'] = county
        if city:
            params['city'] = city
        if zip_code:
            params['zip'] = zip_code
        if limit:
            params['limit'] = min(int(limit), 1000)  # Cap at 1000
        
        # Make API call to Attom preforeclosure endpoint
        logger.info(f"{API_NAME_ATTOM} Preforeclosure Request - URL: {ATTOM_PREFORECLOSURE_ENDPOINT}, Params: {params}")
        
        response = requests.get(ATTOM_PREFORECLOSURE_ENDPOINT, headers=headers, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
        
        # Store raw response
        try:
            raw_response_json = response.json()
            raw_response_text = json.dumps(raw_response_json, indent=2)
        except (json.JSONDecodeError, ValueError):
            raw_response_text = response.text
            raw_response_json = {}
        
        logger.info(f"{API_NAME_ATTOM} Preforeclosure Response - Status: {response.status_code}")
        
        if response.status_code != HTTP_STATUS_OK:
            try:
                error_data = response.json()
                error_detail = error_data.get(ERROR_RESPONSE_KEY_STATUS, {}).get(ERROR_RESPONSE_KEY_MSG, '') if isinstance(error_data, dict) else str(error_data)
                error_msg = f'{API_NAME_ATTOM} error: {response.status_code} - {error_detail}'
            except (json.JSONDecodeError, ValueError):
                error_msg = f'{API_NAME_ATTOM} error: {response.status_code} - {response.text[:ERROR_TEXT_MAX_LENGTH]}'
            
            return Response({
                'success': False,
                'error': error_msg,
                'raw_response': raw_response_json
            }, status=HTTP_STATUS_BAD_REQUEST)
        
        # Extract metrics from response
        extracted_metrics: List[Dict[str, Any]] = []
        
        # The response structure may vary, but typically it's a list of properties or a property array
        properties = []
        if isinstance(raw_response_json, dict):
            # Try common response structures
            if 'property' in raw_response_json:
                properties = raw_response_json['property'] if isinstance(raw_response_json['property'], list) else [raw_response_json['property']]
            elif 'properties' in raw_response_json:
                properties = raw_response_json['properties'] if isinstance(raw_response_json['properties'], list) else [raw_response_json['properties']]
            elif 'results' in raw_response_json:
                properties = raw_response_json['results'] if isinstance(raw_response_json['results'], list) else [raw_response_json['results']]
        elif isinstance(raw_response_json, list):
            properties = raw_response_json
        
        # Extract required metrics from each property
        for prop in properties:
            if not isinstance(prop, dict):
                continue
                
            metrics: Dict[str, Any] = {}
            
            # Auction Date
            auction_date = None
            foreclosure = prop.get('foreclosure', {})
            if isinstance(foreclosure, dict):
                auction_date = foreclosure.get('auctionDate') or foreclosure.get('auction_date')
            if not auction_date:
                # Try alternative paths
                auction_date = prop.get('auctionDate') or prop.get('auction_date')
            if auction_date:
                try:
                    metrics['auction_date_attom'] = str(pd.to_datetime(auction_date).date())
                except (ValueError, TypeError):
                    metrics['auction_date_attom'] = str(auction_date)
            
            # Property Owner Name
            owner_name = None
            owner = prop.get('owner', {})
            if isinstance(owner, dict):
                owner_name = owner.get('name')
            if not owner_name:
                owner_name = prop.get('ownerName') or prop.get('owner_name')
            if owner_name:
                metrics['property_owner_name_attom'] = str(owner_name)
            
            # Property Address
            address = None
            address_obj = prop.get('address', {})
            if isinstance(address_obj, dict):
                # Build full address from components
                line1 = address_obj.get('line1') or address_obj.get('addressLine1') or ''
                line2 = address_obj.get('line2') or address_obj.get('addressLine2') or ''
                city_addr = address_obj.get('city') or ''
                state_addr = address_obj.get('state') or ''
                zip_addr = address_obj.get('zip') or address_obj.get('zipcode') or ''
                
                parts = [line1, line2, city_addr, state_addr, zip_addr]
                address = ', '.join([p for p in parts if p])
            if not address:
                address = prop.get('propertyAddress') or prop.get('property_address') or prop.get('address')
            if address:
                metrics['property_address'] = str(address)
            
            # Value
            value = None
            valuation = prop.get('valuation', {})
            if isinstance(valuation, dict):
                avm = valuation.get('avm', {})
                if isinstance(avm, dict):
                    value = avm.get('value')
            if not value:
                value = prop.get('value') or prop.get('estimatedValue') or prop.get('estimated_value')
            if value:
                try:
                    metrics['value_attom'] = float(value)
                except (ValueError, TypeError):
                    pass
            
            # Judgment
            judgment = None
            if isinstance(foreclosure, dict):
                judgment = foreclosure.get('judgmentAmount') or foreclosure.get('judgment_amount')
            if not judgment:
                judgment = prop.get('judgment') or prop.get('judgmentAmount') or prop.get('judgment_amount')
            if judgment:
                try:
                    metrics['judgment_attom'] = float(judgment)
                except (ValueError, TypeError):
                    pass
            
            # Estimated Equity
            equity = None
            equity = prop.get('estimatedEquity') or prop.get('estimated_equity') or prop.get('equity')
            if equity:
                try:
                    metrics['estimated_equity_attom'] = float(equity)
                except (ValueError, TypeError):
                    pass
            
            # Case/Cause Number
            case_number = None
            if isinstance(foreclosure, dict):
                case_number = foreclosure.get('caseNumber') or foreclosure.get('case_number')
            if not case_number:
                case_number = prop.get('caseNumber') or prop.get('case_number') or prop.get('caseCauseNumber') or prop.get('case_cause_number')
            if case_number:
                metrics['case_cause_number'] = str(case_number)
            
            # Only add if we have at least one metric
            if metrics:
                metrics['raw_property_data'] = prop
                extracted_metrics.append(metrics)
        
        return Response({
            'success': True,
            'raw_response': raw_response_json,
            'extracted_metrics': extracted_metrics,
            'total_properties': len(extracted_metrics)
        })
        
    except requests.exceptions.RequestException as e:
        error_msg = f'Network error: {str(e)}'
        logger.error(f"{API_NAME_ATTOM} Preforeclosure Network Error: {error_msg}")
        return Response({
            'success': False,
            'error': error_msg
        }, status=HTTP_STATUS_INTERNAL_SERVER_ERROR)
    except Exception as e:
        error_msg = f'Error processing {API_NAME_ATTOM} preforeclosure response: {str(e)}'
        logger.error(f"{API_NAME_ATTOM} Preforeclosure Error: {error_msg}")
        return Response({
            'success': False,
            'error': error_msg
        }, status=HTTP_STATUS_INTERNAL_SERVER_ERROR)
