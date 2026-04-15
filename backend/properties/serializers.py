from rest_framework import serializers
from typing import Optional, Any, Dict, List
from .models import Property, FilterPreset, PROPERTY_STATUS_CHOICES
from property_details.models import PropertyChangeLog


class PropertySerializer(serializers.ModelSerializer):
    assigned_to_email = serializers.SerializerMethodField()
    assigned_to_name = serializers.SerializerMethodField()
    assigned_to_users = serializers.SerializerMethodField()
    status_display = serializers.SerializerMethodField()
    enrich_status = serializers.SerializerMethodField()
    heirs = serializers.SerializerMethodField()
    # Explicit status field so DRF validates against current choices (allow_blank/allow_null match model)
    status = serializers.ChoiceField(
        choices=PROPERTY_STATUS_CHOICES,
        allow_blank=True,
        allow_null=True,
        required=False,
    )

    class Meta:
        model = Property
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')
    
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        # Cache for assigned_to to avoid multiple queries
        self._assigned_to_cache: dict[int, list] = {}
    
    def _get_assigned_to_users_cached(self, obj: Property) -> list:
        """Get assigned users with caching to avoid multiple queries"""
        if obj.id not in self._assigned_to_cache:
            try:
                # Use prefetched data - prefetch_related should cache this
                # Convert to list immediately to use prefetched cache
                assigned_users = list(obj.assigned_to.all())
                self._assigned_to_cache[obj.id] = assigned_users
            except (AttributeError, TypeError):
                # Fallback if assigned_to is still a ForeignKey (migration not run)
                try:
                    if obj.assigned_to:
                        self._assigned_to_cache[obj.id] = [obj.assigned_to]
                    else:
                        self._assigned_to_cache[obj.id] = []
                except Exception:
                    self._assigned_to_cache[obj.id] = []
        return self._assigned_to_cache[obj.id]
    
    def get_assigned_to_email(self, obj: Property) -> Optional[str]:
        # For backward compatibility, return first assigned user's email
        assigned_users = self._get_assigned_to_users_cached(obj)
        if assigned_users:
            first_user = assigned_users[0]
            if first_user:
                email = getattr(first_user, 'email', None)
                return str(email) if email else None
        return None
    
    def get_assigned_to_name(self, obj: Property) -> Optional[str]:
        # For backward compatibility, return first assigned user's name
        assigned_users = self._get_assigned_to_users_cached(obj)
        if assigned_users:
            user = assigned_users[0]
            if user:
                get_full_name = getattr(user, 'get_full_name', lambda: '')
                full_name = get_full_name()
                email = getattr(user, 'email', '')
                return str(full_name) if full_name else str(email) if email else None
        return None
    
    def get_assigned_to_users(self, obj: Property) -> List[Dict[str, Any]]:
        """Get list of assigned users with id, name, and email (deduped by id)."""
        assigned_users = self._get_assigned_to_users_cached(obj)
        seen_ids: set[int] = set()
        result: List[Dict[str, Any]] = []
        for user in assigned_users:
            if user.id in seen_ids:
                continue
            seen_ids.add(user.id)
            result.append({
                'id': user.id,
                'name': user.get_full_name() or user.email,
                'email': user.email,
            })
        return result
    
    def get_status_display(self, obj: Property) -> Optional[str]:
        if obj.status:
            status_display = obj.get_status_display()  # type: ignore[attr-defined]
            return str(status_display) if status_display else None
        return None
    
    def get_enrich_status(self, obj: Property) -> Dict[str, Optional[Dict[str, Any]]]:
        """Get the last run status for each enrichment API"""
        api_configs = {
            'attom': {
                'display_name': 'Pre-Data API',
                'change_sources': ['pre-data_api_api', 'attom_api'],
            },
            'reapi': {
                'display_name': 'RE API',
                'change_sources': ['re_api_api', 'reapi'],
            },
            'doxpop': {
                'display_name': 'Court Records API',
                'change_sources': ['court_records_api_api', 'doxpop_api'],
            },
            'enformion': {
                'display_name': 'Skip Trace API',
                'change_sources': ['skip_trace_api_api', 'enformion_api'],
            },
        }
        
        result: Dict[str, Optional[Dict[str, Any]]] = {}
        
        # Use prefetched api_call_logs (from Prefetch with to_attr='api_call_logs')
        # Convert to list immediately to avoid any queryset evaluation that might trigger queries
        api_call_logs_attr = getattr(obj, 'api_call_logs', None)
        if api_call_logs_attr is None:
            # Prefetch didn't work - check if change_logs was prefetched
            # Check prefetch cache to avoid queries
            prefetch_cache = getattr(obj, '_prefetched_objects_cache', {})
            change_logs_prefetched = prefetch_cache.get('change_logs', None)
            if change_logs_prefetched:
                # Filter in Python from prefetched data
                api_call_logs = [log for log in change_logs_prefetched if log.field_name == 'api_call']
            else:
                # No prefetch available - return empty to avoid N+1 queries
                api_call_logs = []
        else:
            # Convert to list to ensure we're working with prefetched data
            api_call_logs = list(api_call_logs_attr) if api_call_logs_attr else []
        
        for api_name, config in api_configs.items():
            last_call = None
            # Try to find by change_source first in prefetched data
            for change_source in config['change_sources']:
                for log in api_call_logs:
                    if log.change_source == change_source:
                        last_call = log
                        break
                if last_call:
                    break
            
            # If not found by change_source, try by new_value in prefetched data
            if not last_call:
                for log in api_call_logs:
                    if log.new_value == config['display_name']:
                        last_call = log
                        break
            
            # NO FALLBACK QUERIES - if prefetch didn't work, we accept None
            # This prevents N+1 queries. Prefetch should always work in production.
            
            if last_call:
                notes = last_call.notes or ''
                success = False
                error_message = None
                
                if ':' in notes:
                    after_colon_full = notes.split(':', 1)[1]
                    after_colon = after_colon_full.split('\n')[0].strip()
                    
                    if 'Failed -' in after_colon:
                        parts = after_colon.split('Failed -', 1)
                        if len(parts) > 1:
                            error_message = parts[1].strip()
                        success = False
                    elif after_colon == 'Success':
                        success = True
                    else:
                        success = False
                
                result[api_name] = {
                    'success': success,
                    'error_message': error_message,
                    'last_run_at': last_call.created_at.isoformat(),
                }
            else:
                result[api_name] = None
        
        return result
    
    def get_heirs(self, obj: Property) -> List[Dict[str, Any]]:
        """Get heirs with communication status for this property"""
        # Use prefetched heirs - prefetch_related should cache this
        # Try to get from prefetch cache first, but if not available, use .all()
        # which should use the prefetch cache if prefetch_related worked
        try:
            # Check if prefetch cache exists
            prefetch_cache = getattr(obj, '_prefetched_objects_cache', {})
            if 'heirs' in prefetch_cache:
                heirs = list(prefetch_cache['heirs'])
            else:
                # Use .all() - if prefetch_related worked, this should use cache
                # Convert to list immediately to avoid repeated queries
                heirs = list(obj.heirs.all())
        except Exception:
            # Fallback if anything goes wrong
            heirs = []
        
        # Sort in Python since we're using prefetched data
        heirs_sorted = sorted(heirs, key=lambda h: (h.relationship_label or '', h.name or ''))
        heirs_data: List[Dict[str, Any]] = []
        
        for heir in heirs_sorted:
            # Use prefetched communications - check prefetch cache first
            heir_prefetch_cache = getattr(heir, '_prefetched_objects_cache', {})
            communications_prefetched = heir_prefetch_cache.get('communications', None)
            
            if communications_prefetched is None:
                # Fallback to .all() but convert to list immediately
                communications = list(heir.communications.all())
            else:
                # Use prefetched data
                communications = list(communications_prefetched)
            
            # Calculate counts from prefetched data in Python (no database queries)
            sms_count = sum(1 for comm in communications if comm.communication_type == 'sms')
            call_count = sum(1 for comm in communications if comm.communication_type == 'call')
            email_count = 0  # Not yet implemented
            
            # Get latest communication date from prefetched data
            latest_comm = None
            if communications:
                # Sort by created_at descending and get first
                latest_comm = max(communications, key=lambda c: c.created_at)
            latest_comm_date = latest_comm.created_at.isoformat() if latest_comm else None
            
            heirs_data.append({
                'id': heir.id,
                'name': heir.name,
                'relationship': heir.relationship,
                'relationship_label': heir.relationship_label,
                'percentage': float(heir.percentage) if heir.percentage else None,
                'is_deceased': heir.is_deceased,
                'contact_status': heir.contact_status,
                'contact_status_display': heir.get_contact_status_display() if heir.contact_status else 'Not Contacted',
                'communications': {
                    'sms': sms_count,
                    'call': call_count,
                    'email': email_count,
                },
                'latest_communication_date': latest_comm_date,
            })
        
        return heirs_data


class FilterPresetSerializer(serializers.ModelSerializer):
    class Meta:
        model = FilterPreset
        fields = ['id', 'name', 'filters', 'show_archived', 'global_search', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
