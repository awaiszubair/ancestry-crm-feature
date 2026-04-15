"""
Constants for API enrichment app.
"""
from typing import Final

# API Base URLs
ATTOM_API_BASE_URL: Final[str] = 'https://api.gateway.attomdata.com'
ATTOM_API_ENDPOINT: Final[str] = 'https://api.gateway.attomdata.com/propertyapi/v1.0.0/property/detail'
ATTOM_PREFORECLOSURE_ENDPOINT: Final[str] = 'https://api.gateway.attomdata.com/propertyapi/v1.0.0/property/foreclosure'

RE_API_BASE_URL: Final[str] = 'https://api.realestateapi.com'
RE_API_ENDPOINT: Final[str] = 'https://api.realestateapi.com/v2/PropertyDetail'

DOXPOP_API_BASE_URL: Final[str] = 'https://api.doxpop.com'
DOXPOP_API_ENDPOINT: Final[str] = 'https://api.doxpop.com/cases.json'  # Use cases.json for case_number searches (not actors_cases.json)

ENFORMION_API_BASE_URL: Final[str] = 'https://devapi.enformion.com'
ENFORMION_API_ENDPOINT: Final[str] = 'https://devapi.enformion.com/v1/people/search'
ENFORMION_CONTACT_ENRICH_ENDPOINT: Final[str] = 'https://devapi.enformion.com/Contact/Enrich'
ENFORMION_HEADER_GALAXY_AP_NAME: Final[str] = 'galaxy-ap-name'
ENFORMION_HEADER_GALAXY_AP_PASSWORD: Final[str] = 'galaxy-ap-password'
ENFORMION_HEADER_GALAXY_SEARCH_TYPE: Final[str] = 'galaxy-search-type'
ENFORMION_SEARCH_TYPE_CONTACT_ENRICH: Final[str] = 'DevAPIContactEnrich'

# API Names
API_NAME_ATTOM: Final[str] = 'Pre-Data API'
API_NAME_RE_API: Final[str] = 'RE API'
API_NAME_DOXPOP: Final[str] = 'Court Records API'
API_NAME_ENFORMION: Final[str] = 'Skip Trace API'

# HTTP Headers
HEADER_API_KEY: Final[str] = 'apikey'
HEADER_ACCEPT: Final[str] = 'accept'
HEADER_X_API_KEY: Final[str] = 'x-api-key'
HEADER_CONTENT_TYPE: Final[str] = 'Content-Type'
HEADER_AUTHORIZATION: Final[str] = 'Authorization'

HEADER_VALUE_JSON: Final[str] = 'application/json'
AUTH_BASIC_PREFIX: Final[str] = 'Basic'

# HTTP Status Codes
HTTP_STATUS_OK: Final[int] = 200
HTTP_STATUS_BAD_REQUEST: Final[int] = 400
HTTP_STATUS_NOT_FOUND: Final[int] = 404
HTTP_STATUS_INTERNAL_SERVER_ERROR: Final[int] = 500

# Request Configuration
REQUEST_TIMEOUT_SECONDS: Final[int] = 30

# Response Truncation Limits
ERROR_TEXT_MAX_LENGTH: Final[int] = 200
RESPONSE_TEXT_MAX_LENGTH: Final[int] = 500

# Data Processing Limits
MAX_RELATIVES_TO_PROCESS: Final[int] = 5

# Error Messages
ERROR_CREDENTIALS_NOT_CONFIGURED: Final[str] = 'API credentials not configured. Please configure them in Settings.'
ERROR_PROPERTY_NOT_FOUND: Final[str] = 'Property not found'
ERROR_ADDRESS_REQUIRED: Final[str] = 'Property address is required for {api_name} lookup'
ERROR_CITY_REQUIRED: Final[str] = 'Property city is required for {api_name} lookup. Please add the city in the property details.'
ERROR_STATE_REQUIRED: Final[str] = 'Property state is required for {api_name} lookup. Please add the state in the property details.'
ERROR_CASE_NUMBER_REQUIRED: Final[str] = 'Case number is required for {api_name} lookup'
ERROR_OWNER_NAME_REQUIRED: Final[str] = 'Owner name is required for {api_name} lookup'

# Success Messages
MESSAGE_ENRICHMENT_SUCCESS: Final[str] = 'Property enriched successfully. {count} field(s) updated.'
MESSAGE_NO_NEW_DATA: Final[str] = 'API call successful but no new data found to update.'

# API Response Field Paths
ATTOM_RESPONSE_PROPERTY_PATH: Final[str] = 'property'
ATTOM_RESPONSE_OWNER_NAME_PATH: Final[tuple[str, str]] = ('owner', 'name')
ATTOM_RESPONSE_VALUATION_PATH: Final[tuple[str, str, str]] = ('valuation', 'avm', 'value')
ATTOM_RESPONSE_AUCTION_DATE_PATH: Final[tuple[str, str]] = ('foreclosure', 'auctionDate')
ATTOM_RESPONSE_JUDGMENT_PATH: Final[tuple[str, str]] = ('foreclosure', 'judgmentAmount')

RE_API_RESPONSE_PROPERTY_PATH: Final[str] = 'property'
RE_API_RESPONSE_OWNER_NAME_PATH: Final[str] = 'owner_name'
RE_API_RESPONSE_ESTIMATED_VALUE_PATH: Final[str] = 'estimated_value'
RE_API_RESPONSE_JUDGMENT_PATH: Final[str] = 'judgment_amount'

DOXPOP_RESPONSE_CASE_PATH: Final[str] = 'case'
DOXPOP_RESPONSE_AUCTION_DATE_PATH: Final[str] = 'auction_date'
DOXPOP_RESPONSE_JUDGMENT_PATH: Final[str] = 'judgment_amount'

ENFORMION_RESPONSE_RELATIVES_PATH: Final[str] = 'relatives'
ENFORMION_RESPONSE_RELATIVE_NAME_PATH: Final[str] = 'name'
ENFORMION_RESPONSE_RELATIVE_CONTACT_PATH: Final[str] = 'contact'

# API Request Parameter Names
ATTOM_PARAM_ADDRESS1: Final[str] = 'address1'
ATTOM_PARAM_ADDRESS2: Final[str] = 'address2'
ATTOM_PARAM_CITY: Final[str] = 'city'
ATTOM_PARAM_STATE: Final[str] = 'state'

RE_API_PARAM_ADDRESS: Final[str] = 'address'

DOXPOP_PARAM_CASE_NUMBER: Final[str] = 'case_number'  # May need to be adjusted based on actual API parameter name

ENFORMION_PARAM_NAME: Final[str] = 'name'
ENFORMION_PARAM_ADDRESS: Final[str] = 'address'

# Error Response Parsing
ERROR_RESPONSE_KEY_STATUS: Final[str] = 'status'
ERROR_RESPONSE_KEY_MSG: Final[str] = 'msg'
ERROR_TEXT_CITY: Final[str] = 'CITY'
ERROR_TEXT_STATE: Final[str] = 'STATE'

