"""
CSV import/export functionality for properties.
"""
import threading
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.http import FileResponse, HttpResponse
from typing import Any, Union
import pandas as pd

from .models import Property
from .helper.property_helper import find_duplicate_property

from .viewsets import _run_reapi_enrichment
from users.permissions import IsAdminUser
from django.contrib.auth.models import User
from django.db.models import Q
from typing import Optional
from property_details.models import PropertyNote
from property_details.services import note_create


# US state name → abbreviation mapping for CSV imports
_STATE_ABBREVIATIONS = {
    'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR',
    'california': 'CA', 'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE',
    'florida': 'FL', 'georgia': 'GA', 'hawaii': 'HI', 'idaho': 'ID',
    'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA', 'kansas': 'KS',
    'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
    'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS',
    'missouri': 'MO', 'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV',
    'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY',
    'north carolina': 'NC', 'north dakota': 'ND', 'ohio': 'OH', 'oklahoma': 'OK',
    'oregon': 'OR', 'pennsylvania': 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
    'south dakota': 'SD', 'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT',
    'vermont': 'VT', 'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV',
    'wisconsin': 'WI', 'wyoming': 'WY', 'district of columbia': 'DC',
}


def _normalize_state(value: str) -> str:
    """Convert full state name to 2-letter abbreviation. Pass through if already abbreviated."""
    stripped = value.strip()
    if len(stripped) <= 2:
        return stripped.upper()
    lookup = stripped.lower()
    abbr = _STATE_ABBREVIATIONS.get(lookup)
    if abbr:
        return abbr
    return stripped


def _get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None


# Sample CSV content embedded so download works regardless of filesystem/cwd
_SAMPLE_CSV_CONTENT = """Lead Type,Status,Assigned To,Owner Name,Address,City,State,Zip,County,Est. Value,Judgment,Est. Equity,Auction Date,Obituary Link,Cause Number,Notes
MF Deceased,New,admin,Estate of John Smith,123 Main St,Chicago,IL,60601,Cook,250000,50000,200000,2026-03-15,https://example.com/obituary/john-smith,2026-CV-001234,Follow up with heir
MF,Hot Lead,,Estate of Jane Doe,456 Oak Ave,Los Angeles,CA,90001,Los Angeles,450000,,450000,2026-04-01,,2026-CV-005678,
"""


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def download_sample_csv(request: Request) -> Union[FileResponse, HttpResponse, Response]:
    """Download sample CSV template for deceased owners"""
    response = HttpResponse(_SAMPLE_CSV_CONTENT, content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="sample_owners.csv"'
    return response


@api_view(['POST'])
@permission_classes([IsAdminUser])
def upload_csv(request: Request) -> Response:
    """Upload CSV file with deceased owners to merge with existing properties"""
    if 'file' not in request.FILES:
        return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
    
    file = request.FILES['file']
    
    try:
        # Read CSV file
        if file.name.endswith('.csv'):
            df = pd.read_csv(file)
        elif file.name.endswith(('.xlsx', '.xls')):
            df = pd.read_excel(file)
        else:
            return Response({'error': 'Unsupported file format. Please upload CSV or Excel file.'}, 
                          status=status.HTTP_400_BAD_REQUEST)
        
        # Column mappings for all property fields.
        # Sample CSV columns (Est. Value, Judgment, Est. Equity, Auction Date) map to "Data" fields.
        column_mappings = {
            # Auction Dates (sample "Auction Date" -> Data)
            'Auction Date (Data)': 'auction_date_attom',
            'Auction Date (Attom)': 'auction_date_attom',
            'Auction Date': 'auction_date_attom',
            'AuctionDate': 'auction_date_attom',
            'Auction Date (Doxpop)': 'auction_date_doxpop',
            'Auction Date Doxpop': 'auction_date_doxpop',
            'AuctionDateDoxpop': 'auction_date_doxpop',
            
            # Owner Names
            'Owner Name (Data)': 'property_owner_name_attom',
            'Owner Name (Attom)': 'property_owner_name_attom',
            'Owner Name': 'property_owner_name_attom',
            'Owner': 'property_owner_name_attom',
            'Owner Name (RE API)': 'property_owner_name_re_api',
            'Owner Name RE API': 'property_owner_name_re_api',
            'OwnerREAPI': 'property_owner_name_re_api',
            
            # Property Address
            'Property Address': 'property_address',
            'PropertyAddressFull': 'property_address',
            'Address': 'property_address',
            'City': 'property_address_city',
            'PropertyAddressCity': 'property_address_city',
            'State': 'property_address_state',
            'PropertyAddressState': 'property_address_state',
            'County': 'county',
            'PropertyAddressCounty': 'county',
            'County Name': 'county',
            
            # Values (sample "Est. Value" -> Data)
            'Value (Data)': 'value_attom',
            'Value (Attom)': 'value_attom',
            'Value Attom': 'value_attom',
            'EstimatedValue': 'value_attom',
            'Estimated Value': 'value_attom',
            'Est. Value': 'value_attom',
            'Value (RE API)': 'value_re_api',
            'Value RE API': 'value_re_api',
            'RE API': 'value_re_api',
            'Zillow': 'value_attom',  # Map Zillow to value_attom as fallback
            
            # Judgments (sample "Judgment" -> Data)
            'Judgment (Data)': 'judgment_attom',
            'Judgment (Attom)': 'judgment_attom',
            'Judgment Attom': 'judgment_attom',
            'JudgmentAmount': 'judgment_attom',
            'Judgment': 'judgment_attom',
            'Judgment (RE API)': 'judgment_re_api',
            'Judgment RE API': 'judgment_re_api',
            'Judgment (Doxpop)': 'judgment_doxpop',
            'Judgment Doxpop': 'judgment_doxpop',
            
            # Estimated Other Liens
            'Estimated Other Liens': 'estimated_other_liens',
            'Est Lien': 'estimated_other_liens',
            'EstimatedLien': 'estimated_other_liens',
            
            # Estimated Equity (sample "Est. Equity" -> Data)
            'Estimated Equity (Data)': 'estimated_equity_attom',
            'Estimated Equity (Attom)': 'estimated_equity_attom',
            'Estimated Equity Attom': 'estimated_equity_attom',
            'Est Equity': 'estimated_equity_attom',
            'Est. Equity': 'estimated_equity_attom',
            'Estimated Equity (RE API)': 'estimated_equity_re_api',
            'Estimated Equity RE API': 'estimated_equity_re_api',
            
            # Lead Type
            'Lead Type': 'lead_type',
            'LeadType': 'lead_type',

            # Status
            'Status': 'status',

            # Assigned To (special handling - M2M lookup by username)
            'Assigned To': 'assigned_to',
            'AssignedTo': 'assigned_to',

            # Zip
            'Zip': 'property_address_zip',
            'Zip Code': 'property_address_zip',
            'ZipCode': 'property_address_zip',
            'PropertyAddressZip': 'property_address_zip',

            # Case/Cause Number
            'Case/Cause Number': 'case_cause_number',
            'Case Number': 'case_cause_number',
            'CaseNumber': 'case_cause_number',
            'Cause Number': 'case_cause_number',
            'CauseNumber': 'case_cause_number',
            
            # Obituary
            'Obituary': 'obituary_link',
            'Obituary Link': 'obituary_link',
            'ObituaryLink': 'obituary_link',
            
            # Heirs
            'Heir 1 Name': 'heir_1_name',
            'Heir1Name': 'heir_1_name',
            'Heir 1 Ownership': 'heir_1_ownership',
            'Heir1Ownership': 'heir_1_ownership',
            'Heir 2 Name': 'heir_2_name',
            'Heir2Name': 'heir_2_name',
            'Heir 2 Ownership': 'heir_2_ownership',
            'Heir2Ownership': 'heir_2_ownership',
            'Heir 3 Name': 'heir_3_name',
            'Heir3Name': 'heir_3_name',
            'Heir 3 Ownership': 'heir_3_ownership',
            'Heir3Ownership': 'heir_3_ownership',
            
            # Complete Obituary
            'Complete Obituary 1': 'complete_obituary_1',
            'CompleteObituary1': 'complete_obituary_1',
            'Complete Obituary 2': 'complete_obituary_2',
            'CompleteObituary2': 'complete_obituary_2',
            'Complete Obituary 3': 'complete_obituary_3',
            'CompleteObituary3': 'complete_obituary_3',
            
            # Relatives
            'Relative 1 Name': 'relative_1_name',
            'Relative1Name': 'relative_1_name',
            'Relative 1 Contact': 'relative_1_contact',
            'Relative1Contact': 'relative_1_contact',
            'Relative 2 Name': 'relative_2_name',
            'Relative2Name': 'relative_2_name',
            'Relative 2 Contact': 'relative_2_contact',
            'Relative2Contact': 'relative_2_contact',
            'Relative 3 Name': 'relative_3_name',
            'Relative3Name': 'relative_3_name',
            'Relative 3 Contact': 'relative_3_contact',
            'Relative3Contact': 'relative_3_contact',
            'Relative 4 Name': 'relative_4_name',
            'Relative4Name': 'relative_4_name',
            'Relative 4 Contact': 'relative_4_contact',
            'Relative4Contact': 'relative_4_contact',
            'Relative 5 Name': 'relative_5_name',
            'Relative5Name': 'relative_5_name',
            'Relative 5 Contact': 'relative_5_contact',
            'Relative5Contact': 'relative_5_contact',
            
            # Obituary Summary
            'Obituary Summary': 'obituary_summary',
            'ObituarySummary': 'obituary_summary',
            
            # Fractional Ownership
            'Fractional Ownership Heir 1': 'fractional_ownership_heir_1',
            'FractionalOwnershipHeir1': 'fractional_ownership_heir_1',
            'Fractional Ownership Heir 2': 'fractional_ownership_heir_2',
            'FractionalOwnershipHeir2': 'fractional_ownership_heir_2',
            'Fractional Ownership Heir 3': 'fractional_ownership_heir_3',
            'FractionalOwnershipHeir3': 'fractional_ownership_heir_3',
            
            # MLS Information
            'Active MLS': 'active_mls',
            'ActiveMLS': 'active_mls',
            'MLS List Date': 'mls_list_date',
            'MLSListDate': 'mls_list_date',
            'MLS Price': 'mls_price',
            'MLSPrice': 'mls_price',
            
            # Notes, Logs, Alerts
            'Notes': 'notes',
            'Text Logs': 'text_logs',
            'TextLogs': 'text_logs',
            'Call Logs': 'call_logs',
            'CallLogs': 'call_logs',
            'Alerts': 'alerts',
        }
        
        mapping = column_mappings

        imported_count = 0
        updated_count = 0
        skipped_count = 0
        errors = []
        affected_ids = []
        
        for index, row in df.iterrows():
            try:
                # Prepare data for Property model
                property_data = {}
                for csv_col, model_field in mapping.items():
                    # Try exact match first
                    if csv_col in df.columns:
                        value = row[csv_col]
                    # Try case-insensitive match
                    else:
                        matching_col = None
                        for col in df.columns:
                            if col.strip().lower() == csv_col.strip().lower():
                                matching_col = col
                                break
                        if matching_col:
                            value = row[matching_col]
                        else:
                            value = None
                    
                    if value is not None:
                        # Handle NaN values
                        if pd.isna(value):
                            value = None
                        # Convert dates
                        elif 'date' in model_field.lower() and not pd.isna(value):
                            try:
                                value = pd.to_datetime(value).date()
                            except (ValueError, TypeError):
                                value = None
                        # Convert numeric/decimal values
                        elif any(keyword in model_field.lower() for keyword in ['value', 'judgment', 'lien', 'equity', 'price', 'fractional']):
                            try:
                                if pd.notna(value):
                                    # Handle string values with dollar signs, commas, quotes, and whitespace
                                    if isinstance(value, str):
                                        # Remove dollar signs, commas, quotes, and whitespace
                                        value = value.replace('$', '').replace(',', '').replace('"', '').replace("'", '').strip()
                                    value = float(value)
                                else:
                                    value = None
                            except (ValueError, TypeError):
                                value = None
                        # Convert boolean for Active MLS
                        elif model_field == 'active_mls':
                            if pd.notna(value):
                                value_str = str(value).upper().strip()
                                if value_str in ['T', 'TRUE', '1', 'YES', 'Y']:
                                    value = 'T'
                                else:
                                    value = 'F'
                            else:
                                value = 'F'
                        
                        # Normalize state names to 2-letter abbreviations
                        if model_field == 'property_address_state' and value is not None and isinstance(value, str):
                            value = _normalize_state(value)

                        if value is not None and value != '':
                            property_data[model_field] = value
                
                # Normalize lead_type display values to DB values
                lead_type_map = {
                    'mf': 'mf', 'mf_deceased': 'mf_deceased',
                    'mf deceased': 'mf_deceased',
                    'victim': 'victim', 'surplus': 'surplus',
                    'other': 'other',
                }
                if 'lead_type' in property_data:
                    raw = str(property_data['lead_type']).strip().lower().replace(' ', '_')
                    property_data['lead_type'] = lead_type_map.get(raw)
                    if property_data['lead_type'] is None:
                        del property_data['lead_type']

                # Normalize status display values to DB values
                status_map = {
                    'new': 'new', 'hot lead': 'hot_lead', 'hot_lead': 'hot_lead',
                    'in progress': 'in_progress', 'in_progress': 'in_progress',
                    'attempted': 'attempted', 'contact made': 'contact_made',
                    'contact_made': 'contact_made', 'under contract': 'under_contract',
                    'under_contract': 'under_contract',
                }
                if 'status' in property_data:
                    raw = str(property_data['status']).strip().lower()
                    property_data['status'] = status_map.get(raw)
                    if property_data['status'] is None:
                        del property_data['status']

                # Extract assigned_to usernames before create/merge (M2M field)
                assigned_to_usernames = None
                if 'assigned_to' in property_data:
                    raw_assigned = str(property_data.pop('assigned_to')).strip()
                    if raw_assigned:
                        assigned_to_usernames = [u.strip() for u in raw_assigned.split(',') if u.strip()]

                # Extract notes content before create/merge (will create PropertyNote)
                note_content = None
                if 'notes' in property_data:
                    raw_notes = str(property_data.pop('notes')).strip()
                    if raw_notes:
                        note_content = raw_notes

                # Mandatory fields for import: Owner Name, Address, City, State
                owner_name = property_data.get('property_owner_name_attom')
                address = property_data.get('property_address')
                city = property_data.get('property_address_city')
                state = property_data.get('property_address_state')
                missing = []
                if not owner_name or (isinstance(owner_name, str) and not owner_name.strip()):
                    missing.append('Owner Name')
                if not address or (isinstance(address, str) and not address.strip()):
                    missing.append('Address')
                if not city or (isinstance(city, str) and not city.strip()):
                    missing.append('City')
                if not state or (isinstance(state, str) and not state.strip()):
                    missing.append('State')
                if missing:
                    row_num = int(index) + 2 if isinstance(index, (int, float)) else 2
                    errors.append(f"Row {row_num}: Missing required fields: {', '.join(missing)}")
                    skipped_count += 1
                    continue

                # De-duplicate: prefer cause number, fall back to address
                cause_number = property_data.get('case_cause_number')
                if cause_number and str(cause_number).strip():
                    existing = Property.objects.filter(case_cause_number__iexact=str(cause_number).strip()).first()
                else:
                    existing = find_duplicate_property(address, city, state)

                # Look up assigned_to users (case-insensitive)
                assigned_users = None
                if assigned_to_usernames:
                    q = Q()
                    for uname in assigned_to_usernames:
                        q |= Q(username__iexact=uname)
                    assigned_users = User.objects.filter(q)

                uploading_user = _get_user_from_request(request)

                if existing:
                    # Overwrite existing property with all CSV values
                    for field, value in property_data.items():
                        if value is not None and value != '':
                            setattr(existing, field, value)
                    existing.save()
                    if assigned_users and assigned_users.exists():
                        existing.assigned_to.set(assigned_users)
                    if note_content and uploading_user:
                        already_exists = PropertyNote.objects.filter(property=existing, content=note_content.strip()).exists()
                        if not already_exists:
                            note_create(property_obj=existing, content=note_content, created_by=uploading_user, change_source='csv_upload')
                    affected_ids.append(existing.id)
                    updated_count += 1
                else:
                    # Create new property
                    new_property = Property.objects.create(**property_data)
                    if assigned_users and assigned_users.exists():
                        new_property.assigned_to.set(assigned_users)
                    if note_content and uploading_user:
                        note_create(property_obj=new_property, content=note_content, created_by=uploading_user, change_source='csv_upload')
                    affected_ids.append(new_property.id)
                    imported_count += 1
                    # Trigger RE API enrichment in background
                    if uploading_user:
                        thread = threading.Thread(
                            target=_run_reapi_enrichment,
                            args=(new_property.id, uploading_user.id),
                            daemon=True,
                        )
                        thread.start()
                    
            except Exception as e:
                row_num = int(index) + 2 if isinstance(index, (int, float)) else 2  # +2 because index is 0-based and we have header
                error_str = str(e)
                # Make DB errors more human-readable
                if 'value too long for type character varying' in error_str:
                    error_msg = f"Row {row_num}: A field value is too long for the database column. Check that State is a 2-letter abbreviation (e.g. 'FL' not 'Florida')."
                else:
                    error_msg = f"Row {row_num}: {error_str}"
                errors.append(error_msg)
                skipped_count += 1
                continue
        
        has_any_success = imported_count > 0 or updated_count > 0
        result = {
            'success': has_any_success,
            'imported': imported_count,
            'updated': updated_count,
            'skipped': skipped_count,
            'total_rows': len(df),
            'affected_ids': affected_ids,
            'errors': errors[:10]  # Limit errors to first 10
        }

        if len(errors) > 10:
            result['error_message'] = f'... and {len(errors) - 10} more errors'

        if not has_any_success and errors:
            result['error'] = errors[0]
            if len(errors) > 1:
                result['error_message'] = f'All {skipped_count} rows failed. First error: {errors[0]}'

        return Response(result)
        
    except Exception as e:
        return Response({
            'error': f'Error processing file: {str(e)}'
        }, status=status.HTTP_400_BAD_REQUEST)

