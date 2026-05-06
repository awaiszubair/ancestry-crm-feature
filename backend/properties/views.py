from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Exists, OuterRef, Max
from typing import Any
import logging

from django.contrib.auth.models import User
from typing import Optional

from .models import Property, FilterPreset, PROPERTY_STATUS_CHOICES
from .serializers import FilterPresetSerializer
from .helper.property_helper import log_property_change
from notifications.services.notification_service import create_notification

logger = logging.getLogger(__name__)


def _get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def autocomplete(request: Request) -> Response:
    """Get unique values for autocomplete"""
    field = request.query_params.get('field', None)
    query = request.query_params.get('query', '')
    
    if not field:
        return Response({'error': 'Field parameter is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Valid fields for autocomplete
    valid_fields = [
        'property_owner_name_attom',
        'property_address',
        'property_address_city',
        'case_cause_number'
    ]
    
    if field not in valid_fields:
        return Response({'error': 'Invalid field'}, status=status.HTTP_400_BAD_REQUEST)
    
    queryset = Property.objects.all()
    
    # Filter by query if provided
    if query:
        queryset = queryset.filter(**{f'{field}__icontains': query})
    
    # Get distinct values, excluding null/empty
    values = queryset.exclude(**{field: None}).exclude(**{field: ''}).values_list(field, flat=True).distinct()[:50]
    
    return Response({
        'results': list(values)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_states(request: Request) -> Response:
    """Get unique state values"""
    states = Property.objects.exclude(property_address_state=None).exclude(property_address_state='').values_list('property_address_state', flat=True).distinct().order_by('property_address_state')
    return Response({
        'results': list(states)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_property_statistics(request: Request) -> Response:
    """Get summary statistics for all properties"""
    from django.db.models import Sum, Q, Count, Exists, OuterRef, Max
    from django.utils import timezone
    from datetime import date
    from property_details.models import PropertyChangeLog
    
    # Get archived filter
    archived = request.query_params.get('archived', None)
    queryset = Property.objects.all()

    # Restrict members to only their assigned properties
    profile = getattr(request.user, 'profile', None)
    if profile and profile.role == 'member':
        queryset = queryset.filter(assigned_to=request.user)

    if archived is not None:
        archived_bool = archived.lower() == 'true' or archived == '1'
        queryset = queryset.filter(archived=archived_bool)
    
    # Apply same filtering logic as PropertyViewSet (from properties.viewsets)
    property_owner_name_attom = request.query_params.get('property_owner_name_attom', None)
    if property_owner_name_attom:
        queryset = queryset.filter(property_owner_name_attom__icontains=property_owner_name_attom)
    
    property_address = request.query_params.get('property_address', None)
    if property_address:
        queryset = queryset.filter(property_address__icontains=property_address)
    
    property_address_city = request.query_params.get('property_address_city', None)
    if property_address_city:
        queryset = queryset.filter(property_address_city__icontains=property_address_city)
    
    property_address_state = request.query_params.get('property_address_state', None)
    if property_address_state:
        # Support multiple states (comma-separated)
        states = [s.strip() for s in property_address_state.split(',') if s.strip()]
        if states:
            state_filter: Q = Q()
            for state in states:
                state_filter = state_filter | Q(property_address_state__icontains=state)
            queryset = queryset.filter(state_filter)
    
    case_cause_number = request.query_params.get('case_cause_number', None)
    if case_cause_number:
        queryset = queryset.filter(case_cause_number__icontains=case_cause_number)
    
    value_attom__gte = request.query_params.get('value_attom__gte', None)
    if value_attom__gte:
        queryset = queryset.filter(value_attom__gte=value_attom__gte)
    
    value_attom__lte = request.query_params.get('value_attom__lte', None)
    if value_attom__lte:
        queryset = queryset.filter(value_attom__lte=value_attom__lte)
    
    estimated_equity_attom__gte = request.query_params.get('estimated_equity_attom__gte', None)
    if estimated_equity_attom__gte:
        queryset = queryset.filter(estimated_equity_attom__gte=estimated_equity_attom__gte)
    
    estimated_equity_attom__lte = request.query_params.get('estimated_equity_attom__lte', None)
    if estimated_equity_attom__lte:
        queryset = queryset.filter(estimated_equity_attom__lte=estimated_equity_attom__lte)
    
    auction_date_attom__gte = request.query_params.get('auction_date_attom__gte', None)
    if auction_date_attom__gte:
        queryset = queryset.filter(auction_date_attom__gte=auction_date_attom__gte)
    
    auction_date_attom__lte = request.query_params.get('auction_date_attom__lte', None)
    if auction_date_attom__lte:
        queryset = queryset.filter(auction_date_attom__lte=auction_date_attom__lte)
    
    # Global search across all text fields
    search_query = request.query_params.get('search', None)
    if search_query:
        search_filter = Q(
            Q(property_owner_name_attom__icontains=search_query) |
            Q(property_owner_name_re_api__icontains=search_query) |
            Q(property_address__icontains=search_query) |
            Q(property_address_city__icontains=search_query) |
            Q(property_address_state__icontains=search_query) |
            Q(case_cause_number__icontains=search_query) |
            Q(notes__icontains=search_query) |
            Q(obituary_link__icontains=search_query)
        )
        try:
            numeric_value = float(search_query)
            search_filter |= Q(
                Q(value_attom=numeric_value) |
                Q(value_re_api=numeric_value) |
                Q(judgment_attom=numeric_value) |
                Q(estimated_equity_attom=numeric_value) |
                Q(estimated_equity_re_api=numeric_value)
            )
        except (ValueError, TypeError):
            pass
        queryset = queryset.filter(search_filter)

    # Occupancy status filtering
    occupancy_status = request.query_params.get('occupancy_status', None)
    if occupancy_status:
        statuses = [s.strip() for s in occupancy_status.split(',') if s.strip()]
        if statuses:
            queryset = queryset.filter(occupancy_status__in=statuses)

    # Lead type filtering
    lead_type = request.query_params.get('lead_type', None)
    if lead_type:
        types = [t.strip() for t in lead_type.split(',') if t.strip()]
        if types:
            queryset = queryset.filter(lead_type__in=types)

    # Active or Recent MLS listing filter
    active_or_recent_mls_listing = request.query_params.get('active_or_recent_mls_listing', None)
    if active_or_recent_mls_listing is not None and active_or_recent_mls_listing != '':
        val = active_or_recent_mls_listing.strip().lower()
        if val in ('y', 'n'):
            queryset = queryset.filter(active_or_recent_mls_listing=val)
        elif val in ('blank', '__blank__', 'null'):
            queryset = queryset.filter(
                Q(active_or_recent_mls_listing__isnull=True) | Q(active_or_recent_mls_listing='')
            )

    # Deceased status filter
    is_deceased = request.query_params.get('is_deceased', None)
    if is_deceased is not None:
        is_deceased_bool = is_deceased.lower() == 'true' or is_deceased == '1'
        queryset = queryset.filter(is_deceased=is_deceased_bool)

    # Enrich status filtering (same logic as PropertyViewSet)
    enrich_status_filters = {
        'enrich_status_attom': {
            'change_sources': ['pre-data_api_api', 'attom_api'],
            'display_name': 'Pre-Data API',
        },
        'enrich_status_reapi': {
            'change_sources': ['re_api_api', 'reapi'],
            'display_name': 'RE API',
        },
        'enrich_status_doxpop': {
            'change_sources': ['court_records_api_api', 'doxpop_api'],
            'display_name': 'Court Records API',
        },
        'enrich_status_enformion': {
            'change_sources': ['skip_trace_api_api', 'enformion_api'],
            'display_name': 'Skip Trace API',
        },
    }
    
    for filter_key, api_config in enrich_status_filters.items():
        enrich_status = request.query_params.get(filter_key, None)
        if enrich_status:
            # Support multiple statuses (comma-separated)
            statuses = [s.strip() for s in enrich_status.split(',') if s.strip()]
            valid_statuses = [s for s in statuses if s in ['not_called', 'success', 'failed']]
            if valid_statuses:
                status_filter: Q = Q()
                failed_property_ids_list: list[int] = []
                
                for status_val in valid_statuses:
                    if status_val == 'not_called':
                        # Properties that have NO change log entry for this API
                        status_filter = status_filter | ~Exists(  # type: ignore[assignment]
                            PropertyChangeLog.objects.filter(
                                property=OuterRef('pk'),
                                field_name='api_call',
                                change_source__in=api_config['change_sources']
                            )
                        )
                    elif status_val == 'success':
                        # Properties that have at least one successful API call
                        success_notes_pattern = f"{api_config['display_name']}: Success"
                        status_filter = status_filter | Exists(  # type: ignore[assignment]
                            PropertyChangeLog.objects.filter(
                                property=OuterRef('pk'),
                                field_name='api_call',
                                change_source__in=api_config['change_sources'],
                                notes__contains=success_notes_pattern
                            )
                        )
                    elif status_val == 'failed':
                        # Properties that have a failed API call (checking the last call for each property)
                        failed_notes_pattern = f"{api_config['display_name']}: Failed"
                        from django.db.models import Max
                        
                        # Get the last call ID for each property for this API
                        last_call_ids = PropertyChangeLog.objects.filter(
                            field_name='api_call',
                            change_source__in=api_config['change_sources']
                        ).values('property_id').annotate(
                            last_call_id=Max('id')
                        )
                        
                        # Find properties where the last call was a failure
                        for item in last_call_ids:
                            last_call = PropertyChangeLog.objects.filter(id=item['last_call_id']).first()
                            if last_call and failed_notes_pattern in (last_call.notes or ''):
                                failed_property_ids_list.append(item['property_id'])
                
                # Apply filters
                if failed_property_ids_list:
                    status_filter = status_filter | Q(id__in=failed_property_ids_list)  # type: ignore[assignment]
                
                if status_filter:
                    queryset = queryset.filter(status_filter).distinct()
    
    # Total properties
    total_properties = queryset.count()
    
    # Total estimated equity (use attom first, then re_api as fallback)
    total_equity: float = 0.0
    for prop in queryset.only('estimated_equity_attom', 'estimated_equity_re_api'):
        equity = float(prop.estimated_equity_attom) if prop.estimated_equity_attom else (float(prop.estimated_equity_re_api) if prop.estimated_equity_re_api else 0)
        total_equity += equity
    
    # Active judgments (properties with judgment > 0)
    active_judgments = queryset.exclude(
        Q(judgment_attom__isnull=True) | Q(judgment_attom=0)
    ).count()
    
    # Upcoming auctions (auction_date_attom >= today)
    today = date.today()
    upcoming_auctions = queryset.exclude(
        auction_date_attom__isnull=True
    ).filter(auction_date_attom__gte=today).count()
    
    return Response({
        'total_properties': total_properties,
        'total_equity': total_equity,
        'active_judgments': active_judgments,
        'upcoming_auctions': upcoming_auctions
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def bulk_update_properties(request: Request) -> Response:
    """Bulk update status or assigned_to for multiple properties"""
    ids = request.data.get('ids', [])
    
    if not ids:
        return Response({
            'error': 'No property IDs provided'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Get properties
    properties = Property.objects.filter(id__in=ids)
    
    if not properties.exists():
        return Response({
            'error': 'No properties found'
        }, status=status.HTTP_404_NOT_FOUND)
    
    updated_count = 0
    
    # Update status if provided
    new_status = request.data.get('status')
    if new_status:
        valid_statuses = [choice[0] for choice in PROPERTY_STATUS_CHOICES]
        if new_status not in valid_statuses:
            return Response({
                'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        created_by = _get_user_from_request(request)
        
        for prop in properties:
            old_status = prop.status
            prop.status = new_status
            prop.save()
            
            # Log the change
            log_property_change(
                property_obj=prop,
                field_name='status',
                old_value=old_status,
                new_value=new_status,
                changed_by=created_by,
                change_source='user',
                notes='Bulk status update'
            )
            
            # Create notifications for status change
            if old_status != new_status:
                property_owner_name = (
                    prop.property_owner_name_attom or 
                    prop.property_owner_name_re_api or 
                    'Unknown Owner'
                )
                # Refresh to get updated status for display
                prop.refresh_from_db()
                status_display = prop.get_status_display()  # type: ignore[attr-defined]
                assigned_users = prop.assigned_to.all()
                
                for assigned_user in assigned_users:
                    # Don't notify the user who made the change
                    if created_by and assigned_user.id != created_by.id:
                        create_notification(
                            user=assigned_user,
                            notification_type='status_changed',
                            title='Property Status Changed',
                            message=f'Property status changed to "{status_display}" for property: {property_owner_name}',
                            property_obj=prop,
                            created_by=created_by
                        )
            
            updated_count += 1
    
    # Update assigned_to: supports add_assigned_to, remove_assigned_to, and legacy assigned_to
    add_assigned_to = request.data.get('add_assigned_to')
    remove_assigned_to = request.data.get('remove_assigned_to')
    assigned_to = request.data.get('assigned_to')

    has_assign_change = add_assigned_to is not None or remove_assigned_to is not None or assigned_to is not None

    if has_assign_change:
        add_ids = [int(uid) for uid in (add_assigned_to or []) if uid]
        remove_ids = [int(uid) for uid in (remove_assigned_to or []) if uid]

        # Legacy fallback: assigned_to as add-only (or clear all if empty)
        legacy_clear = False
        if assigned_to is not None and add_assigned_to is None and remove_assigned_to is None:
            if isinstance(assigned_to, list):
                add_ids = [int(uid) for uid in assigned_to if uid]
            elif assigned_to:
                add_ids = [int(assigned_to)]
            else:
                legacy_clear = True

        # Validate all user IDs exist
        all_ids = set(add_ids + remove_ids)
        if all_ids:
            existing_users = User.objects.filter(id__in=all_ids)
            if existing_users.count() != len(all_ids):
                return Response({
                    'error': 'One or more users not found'
                }, status=status.HTTP_404_NOT_FOUND)

        for prop in properties:
            old_assigned_ids = list(prop.assigned_to.values_list('id', flat=True))
            old_assigned_users = User.objects.filter(id__in=old_assigned_ids)

            if legacy_clear:
                prop.assigned_to.clear()
            else:
                if remove_ids:
                    prop.assigned_to.remove(*remove_ids)
                if add_ids:
                    prop.assigned_to.add(*add_ids)

            # Log the change
            old_value = ', '.join([u.email for u in old_assigned_users]) if old_assigned_users.exists() else None
            current_assigned_users = prop.assigned_to.all()
            new_value = ', '.join([u.email for u in current_assigned_users]) if current_assigned_users.exists() else None

            log_property_change(
                property_obj=prop,
                field_name='assigned_to',
                old_value=old_value,
                new_value=new_value,
                changed_by=_get_user_from_request(request),
                change_source='user',
                notes='Bulk assignment update'
            )

            # Create notifications for newly assigned users
            property_owner_name = (
                prop.property_owner_name_attom or
                prop.property_owner_name_re_api or
                'Unknown Owner'
            )
            created_by = _get_user_from_request(request)
            newly_added = User.objects.filter(id__in=add_ids)
            for new_user in newly_added:
                if new_user.id not in old_assigned_ids and new_user != request.user:
                    create_notification(
                        user=new_user,
                        notification_type='property_assigned',
                        title='New Property Assigned',
                        message=f'You have been assigned to property: {property_owner_name}',
                        property_obj=prop,
                        created_by=created_by
                    )

            updated_count += 1
    
    # Update archived if provided
    archived = request.data.get('archived')
    if archived is not None:
        created_by = _get_user_from_request(request)

        for prop in properties:
            old_archived = prop.archived
            prop.archived = archived
            prop.save()

            log_property_change(
                property_obj=prop,
                field_name='archived',
                old_value=str(old_archived),
                new_value=str(archived),
                changed_by=created_by,
                change_source='user',
                notes='Bulk archive update'
            )

            updated_count += 1

    return Response({
        'success': True,
        'updated': updated_count,
        'message': f'Successfully updated {updated_count} properties'
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def bulk_delete_properties(request: Request) -> Response:
    """Bulk delete multiple properties"""
    ids = request.data.get('ids', [])
    
    if not ids:
        return Response({
            'error': 'No property IDs provided'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Get properties
    properties = Property.objects.filter(id__in=ids)
    
    if not properties.exists():
        return Response({
            'error': 'No properties found'
        }, status=status.HTTP_404_NOT_FOUND)
    
    deleted_count = 0
    
    # Delete each property
    for prop in properties:
        prop.delete()
        deleted_count += 1
    
    return Response({
        'success': True,
        'deleted': deleted_count,
        'message': f'{deleted_count} {deleted_count == 1 and "property has" or "properties have"} been deleted successfully'
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_filter_presets(request: Request) -> Response:
    """List all filter presets for the current user"""
    user = _get_user_from_request(request)
    if not user:
        return Response({'error': 'User not authenticated'}, status=status.HTTP_401_UNAUTHORIZED)
    
    presets = FilterPreset.objects.filter(user=user).order_by('-updated_at')
    serializer = FilterPresetSerializer(presets, many=True)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_filter_preset(request: Request) -> Response:
    """Create a new filter preset"""
    user = _get_user_from_request(request)
    if not user:
        return Response({'error': 'User not authenticated'}, status=status.HTTP_401_UNAUTHORIZED)
    
    name = request.data.get('name', '').strip()
    if not name:
        return Response({'error': 'Name is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if preset with same name already exists
    if FilterPreset.objects.filter(user=user, name=name).exists():
        return Response({'error': 'A preset with this name already exists'}, status=status.HTTP_400_BAD_REQUEST)
    
    filters = request.data.get('filters', {})
    show_archived = request.data.get('show_archived', False)
    global_search = request.data.get('global_search', '')
    
    preset = FilterPreset.objects.create(
        user=user,
        name=name,
        filters=filters,
        show_archived=show_archived,
        global_search=global_search
    )
    
    serializer = FilterPresetSerializer(preset)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_filter_preset(request: Request, preset_id: int) -> Response:
    """Delete a filter preset"""
    user = _get_user_from_request(request)
    if not user:
        return Response({'error': 'User not authenticated'}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        preset = FilterPreset.objects.get(id=preset_id, user=user)
        preset.delete()
        return Response({'success': True, 'message': 'Preset deleted successfully'})
    except FilterPreset.DoesNotExist:
        return Response({'error': 'Preset not found'}, status=status.HTTP_404_NOT_FOUND)
