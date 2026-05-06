"""
ViewSets for the properties app.
"""
import threading
import logging
from rest_framework import viewsets, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from typing import Any
from django.db.models import Q, Exists, OuterRef, Count, Min, F, Case, When, Value, IntegerField
from django.db.models.functions import Lower, Trim

from .models import Property
from .serializers import PropertySerializer
from property_details.models import PropertyChangeLog

logger = logging.getLogger(__name__)


def _run_reapi_enrichment(property_id: int, user_id: int) -> None:
    """Run RE API enrichment for a property in a background thread."""
    try:
        from platform_settings.models import ApiConfiguration
        from api_enrichment.services.re_api_service import ReApiEnrichmentService
        from django.contrib.auth import get_user_model

        User = get_user_model()
        property_obj = Property.objects.get(id=property_id)
        api_config = ApiConfiguration.objects.first()
        if not api_config:
            logger.warning(f"RE API enrichment skipped for property {property_id}: no API config")
            return
        user = User.objects.get(id=user_id)
        service = ReApiEnrichmentService(property_obj, api_config, user)
        result = service.enrich()
        if result.get('success'):
            logger.info(f"RE API enrichment succeeded for property {property_id}")
        else:
            logger.warning(f"RE API enrichment failed for property {property_id}: {result.get('error')}")
    except Exception as e:
        logger.error(f"RE API enrichment error for property {property_id}: {e}")


class CustomPageNumberPagination(PageNumberPagination):
    """Custom pagination that allows page_size to be set via query parameter"""
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 10000000  # Increased to allow "Select All" functionality


class PropertyViewSet(viewsets.ModelViewSet):
    """
    ViewSet for property list operations only.
    Property detail operations (retrieve, update, destroy, archive) are handled by property_details app.
    """
    queryset = Property.objects.all()
    serializer_class = PropertySerializer
    permission_classes = [IsAuthenticated]
    pagination_class = CustomPageNumberPagination
    
    def create(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        """Create a property and trigger RE API enrichment in the background."""
        response = super().create(request, *args, **kwargs)
        if response.status_code == status.HTTP_201_CREATED:
            property_id = response.data.get('id')
            if property_id:
                thread = threading.Thread(
                    target=_run_reapi_enrichment,
                    args=(property_id, request.user.id),
                    daemon=True,
                )
                thread.start()
        return response

    # Disable detail operations - they are handled by property_details app
    def retrieve(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        """Retrieve is handled by property_details app"""
        return Response({
            'error': 'Use /api/property-details/properties/{id}/ endpoint for property details'
        }, status=status.HTTP_410_GONE)
    
    def update(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        """Update is handled by property_details app"""
        return Response({
            'error': 'Use /api/property-details/properties/{id}/update/ endpoint for property updates'
        }, status=status.HTTP_410_GONE)
    
    def destroy(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        """Destroy is handled by property_details app"""
        return Response({
            'error': 'Use /api/property-details/properties/{id}/delete/ endpoint for property deletion'
        }, status=status.HTTP_410_GONE)
    
    def get_queryset(self) -> Any:
        from heirs.models import Heir
        from communications.models import Communication
        from django.db.models import Prefetch
        
        # Start with base queryset - apply ALL filtering FIRST
        queryset = Property.objects.all()

        # Restrict members to only their assigned properties
        profile = getattr(self.request.user, 'profile', None)
        if profile and profile.role == 'member':
            queryset = queryset.filter(assigned_to=self.request.user)

        archived = self.request.query_params.get('archived', None)
        if archived is not None:
            archived_bool = archived.lower() == 'true' or archived == '1'
            queryset = queryset.filter(archived=archived_bool)
        
        # Global search across all text fields
        search_query = self.request.query_params.get('search', None)
        if search_query:
            search_filter = Q(
                Q(property_owner_name_attom__icontains=search_query) |
                Q(property_owner_name_re_api__icontains=search_query) |
                Q(property_address__icontains=search_query) |
                Q(property_address_city__icontains=search_query) |
                Q(property_address_state__icontains=search_query) |
                Q(county__icontains=search_query) |
                Q(case_cause_number__icontains=search_query) |
                Q(notes__icontains=search_query) |
                Q(property_notes__content__icontains=search_query) |
                # Heir fields
                Q(heirs__name__icontains=search_query) |
                Q(heirs__phone__icontains=search_query) |
                Q(heirs__address__icontains=search_query) |
                Q(heirs__phone_numbers__phone__icontains=search_query) |
                Q(heirs__emails__email__icontains=search_query)
            )
            # Also search in numeric fields if the query is numeric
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
        
        # Filtering
        property_owner_name_attom = self.request.query_params.get('property_owner_name_attom', None)
        if property_owner_name_attom:
            queryset = queryset.filter(property_owner_name_attom__icontains=property_owner_name_attom)
        
        property_address = self.request.query_params.get('property_address', None)
        if property_address:
            queryset = queryset.filter(property_address__icontains=property_address)
        
        property_address_city = self.request.query_params.get('property_address_city', None)
        if property_address_city:
            queryset = queryset.filter(property_address_city__icontains=property_address_city)
        
        county = self.request.query_params.get('county', None)
        if county:
            queryset = queryset.filter(county__icontains=county)

        property_address_state = self.request.query_params.get('property_address_state', None)
        if property_address_state:
            # Support multiple states (comma-separated)
            states = [s.strip() for s in property_address_state.split(',') if s.strip()]
            if states:
                state_filter: Q = Q()
                for state in states:
                    state_filter = state_filter | Q(property_address_state__icontains=state)  # type: ignore[assignment]
                queryset = queryset.filter(state_filter)
        
        case_cause_number = self.request.query_params.get('case_cause_number', None)
        if case_cause_number:
            queryset = queryset.filter(case_cause_number__icontains=case_cause_number)
        
        value_attom__gte = self.request.query_params.get('value_attom__gte', None)
        if value_attom__gte:
            queryset = queryset.filter(value_attom__gte=value_attom__gte)
        
        value_attom__lte = self.request.query_params.get('value_attom__lte', None)
        if value_attom__lte:
            queryset = queryset.filter(value_attom__lte=value_attom__lte)
        
        estimated_equity_attom__gte = self.request.query_params.get('estimated_equity_attom__gte', None)
        if estimated_equity_attom__gte:
            queryset = queryset.filter(estimated_equity_attom__gte=estimated_equity_attom__gte)
        
        estimated_equity_attom__lte = self.request.query_params.get('estimated_equity_attom__lte', None)
        if estimated_equity_attom__lte:
            queryset = queryset.filter(estimated_equity_attom__lte=estimated_equity_attom__lte)
        
        # Date range filtering for auction_date_attom
        auction_date_attom__gte = self.request.query_params.get('auction_date_attom__gte', None)
        if auction_date_attom__gte:
            queryset = queryset.filter(auction_date_attom__gte=auction_date_attom__gte)
        
        auction_date_attom__lte = self.request.query_params.get('auction_date_attom__lte', None)
        if auction_date_attom__lte:
            queryset = queryset.filter(auction_date_attom__lte=auction_date_attom__lte)
        
        # Status filtering - support multiple statuses (comma-separated)
        status = self.request.query_params.get('status', None)
        if status:
            statuses = [s.strip() for s in status.split(',') if s.strip()]
            if statuses:
                property_status_filter: Q = Q()
                for stat in statuses:
                    property_status_filter = property_status_filter | Q(status=stat)  # type: ignore[assignment]
                queryset = queryset.filter(property_status_filter)
        
        # Assigned to filtering - support multiple users (comma-separated)
        assigned_to = self.request.query_params.get('assigned_to', None)
        if assigned_to:
            assigned_values = [s.strip() for s in assigned_to.split(',') if s.strip()]
            if assigned_values:
                has_unassigned = False
                user_ids: list[int] = []
                
                for value in assigned_values:
                    if value == '__unassigned__':
                        has_unassigned = True
                    else:
                        try:
                            user_ids.append(int(value))
                        except (ValueError, TypeError):
                            pass
                
                if has_unassigned:
                    # For ManyToManyField, filter properties with no assigned users
                    queryset = queryset.annotate(assigned_count=Count('assigned_to'))
                    if user_ids:
                        # Include both unassigned and specific users
                        assigned_filter: Q = Q(assigned_count=0) | Q(assigned_to__id__in=user_ids)
                    else:
                        assigned_filter = Q(assigned_count=0)
                else:
                    # Filter by specific user IDs only
                    assigned_filter = Q(assigned_to__id__in=user_ids)
                
                if assigned_filter:
                    queryset = queryset.filter(assigned_filter).distinct()

        # Occupancy status filtering (vacant, occupied, unknown)
        occupancy_status = self.request.query_params.get('occupancy_status', None)
        if occupancy_status:
            statuses = [s.strip() for s in occupancy_status.split(',') if s.strip()]
            if statuses:
                queryset = queryset.filter(occupancy_status__in=statuses)

        # Lead type filtering
        lead_type = self.request.query_params.get('lead_type', None)
        if lead_type:
            types = [t.strip() for t in lead_type.split(',') if t.strip()]
            if types:
                queryset = queryset.filter(lead_type__in=types)

        # Active or Recent MLS listing filter (y, n, or blank)
        active_or_recent_mls_listing = self.request.query_params.get('active_or_recent_mls_listing', None)
        if active_or_recent_mls_listing is not None and active_or_recent_mls_listing != '':
            val = active_or_recent_mls_listing.strip().lower()
            if val in ('y', 'n'):
                queryset = queryset.filter(active_or_recent_mls_listing=val)
            elif val in ('blank', '__blank__', 'null'):
                queryset = queryset.filter(
                    Q(active_or_recent_mls_listing__isnull=True) | Q(active_or_recent_mls_listing='')
                )
        
        # Deceased status filter
        is_deceased = self.request.query_params.get('is_deceased', None)
        if is_deceased is not None:
            is_deceased_bool = is_deceased.lower() == 'true' or is_deceased == '1'
            queryset = queryset.filter(is_deceased=is_deceased_bool)
        
        # Enrich status filtering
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
            enrich_status = self.request.query_params.get(filter_key, None)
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
        
        # Apply ordering if specified
        ordering = self.request.query_params.get('ordering', None)
        if ordering:
            # Validate ordering field to prevent SQL injection
            ordering_fields = ordering.replace('-', '').split(',')
            valid_fields = [
                'auction_date_attom', 'property_owner_name_attom', 'property_address',
                'property_address_city', 'property_address_state', 'county', 'case_cause_number',
                'value_attom', 'value_re_api', 'judgment_attom', 'judgment_re_api',
                'estimated_other_liens',
                'estimated_equity_attom', 'estimated_equity_re_api', 'created_at', 'updated_at',
                'status', 'assigned_to', 'heirs', 'enrich_status',
                'occupancy_status', 'lender', 'lead_type', 'active_or_recent_mls_listing',
                'obituary_link', 'is_deceased',
            ]
            # Text fields that should be sorted case-insensitively
            text_fields = {
                'property_owner_name_attom', 'property_owner_name_re_api',
                'property_address', 'property_address_city', 'property_address_state',
                'county', 'case_cause_number', 'status', 'occupancy_status', 'lender',
                'lead_type', 'active_or_recent_mls_listing', 'obituary_link',
            }
            if all(field.strip() in valid_fields for field in ordering_fields):
                descending = ordering.startswith('-')
                order_field = ordering.lstrip('-')
                if order_field == 'assigned_to':
                    # ManyToMany: order by first assigned user's username (annotation)
                    queryset = queryset.annotate(
                        assigned_to_sort=Min('assigned_to__username')
                    )
                    if descending:
                        queryset = queryset.order_by(F('assigned_to_sort').desc(nulls_first=True))
                    else:
                        queryset = queryset.order_by(F('assigned_to_sort').asc(nulls_last=True))
                elif order_field == 'heirs':
                    # Order by number of heirs (reverse FK count)
                    queryset = queryset.annotate(heirs_count=Count('heirs'))
                    if descending:
                        queryset = queryset.order_by('-heirs_count')
                    else:
                        queryset = queryset.order_by('heirs_count')
                elif order_field == 'enrich_status':
                    # Order by number of API call enrich logs (more = more enriched)
                    queryset = queryset.annotate(
                        enrich_count=Count(
                            'change_logs',
                            filter=Q(change_logs__field_name='api_call')
                        )
                    )
                    if descending:
                        queryset = queryset.order_by('-enrich_count')
                    else:
                        queryset = queryset.order_by('enrich_count')
                elif order_field in text_fields:
                    # Case-insensitive sorting for text fields
                    # Use annotate + order_by annotation for DISTINCT compatibility with PostgreSQL
                    # Trim handles leading/trailing whitespace in data
                    sort_key = f'{order_field}_lower'
                    queryset = queryset.annotate(**{sort_key: Lower(Trim(order_field))})
                    if descending:
                        queryset = queryset.order_by(F(sort_key).desc(nulls_first=True))
                    else:
                        queryset = queryset.order_by(F(sort_key).asc(nulls_last=True))
                else:
                    queryset = queryset.order_by(ordering)
        else:
            # Default ordering when no ordering param is specified
            queryset = queryset.order_by('-created_at')
        
        # Prioritize specific IDs at the top (used after CSV upload)
        prioritize_ids = self.request.query_params.get('prioritize_ids', '')
        if prioritize_ids:
            try:
                id_list = [int(x) for x in prioritize_ids.split(',') if x.strip()]
                if id_list:
                    queryset = queryset.annotate(
                        _is_prioritized=Case(
                            When(id__in=id_list, then=Value(0)),
                            default=Value(1),
                            output_field=IntegerField(),
                        )
                    ).order_by('_is_prioritized', *queryset.query.order_by)
            except (ValueError, TypeError):
                pass

        # Ensure one row per property (ordering by assigned_to or filters on M2M can duplicate rows)
        queryset = queryset.distinct()

        # Apply prefetch_related AFTER all filtering is complete
        # This ensures prefetch works correctly with the filtered queryset
        # CRITICAL: Prefetch must be applied after filtering to work correctly
        change_log_prefetch = Prefetch(
            'change_logs',
            queryset=PropertyChangeLog.objects.filter(
                field_name='api_call'
            ).order_by('-created_at'),
            to_attr='api_call_logs'
        )
        
        # IMPORTANT: Apply prefetch_related to the queryset
        # This must be done AFTER all filtering to ensure prefetch works correctly
        queryset = queryset.prefetch_related(
            'assigned_to',
            Prefetch('heirs', queryset=Heir.objects.order_by('relationship_label', 'name')),
            Prefetch('heirs__communications', queryset=Communication.objects.order_by('-created_at')),
            change_log_prefetch,
        )
        
        return queryset


