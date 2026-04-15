"""
Selectors for reading data - following Service Layer Pattern
All complex read operations for reports should be here
"""
from django.db.models import Count, Q, Sum, Avg, Max, Min
from django.db.models.functions import TruncDate, TruncWeek, TruncMonth
from django.utils import timezone
from datetime import timedelta, date
from typing import Optional, List, Dict, Any
from properties.models import Property
from property_details.models import PropertyNote, PropertyChangeLog
from django.contrib.auth.models import User
from users.models import UserProfile, ActivityLog
from communications.models import Communication
from itertools import chain


def get_user_kpis(
    user_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> List[Dict[str, Any]]:
    """
    Get comprehensive KPIs for a specific user or all users
    Returns detailed metrics for admin reporting
    """
    # Date filtering
    date_filter = Q()
    if start_date:
        date_filter &= Q(created_at__gte=start_date)
    if end_date:
        date_filter &= Q(created_at__lt=end_date)
    
    # User filtering
    user_filter = Q()
    if user_id:
        user_filter = Q(id=user_id)
    
    users = User.objects.filter(user_filter).select_related('profile')
    
    kpi_data = []
    
    for user in users:
        # Properties created - Note: created_by field was removed, so we can't track this
        # Setting to empty/zero since we don't have creation tracking
        properties_created = Property.objects.none()
        properties_created_count = 0
        properties_by_date = []
        properties_by_status = []
        
        # Properties assigned to user (using ManyToManyField)
        properties_assigned = Property.objects.filter(assigned_to=user)
        if start_date:
            properties_assigned = properties_assigned.filter(created_at__gte=start_date)
        if end_date:
            properties_assigned = properties_assigned.filter(created_at__lt=end_date)
        properties_assigned_count = properties_assigned.count()
        
        # Communications initiated
        communications = Communication.objects.filter(initiated_by=user)
        if start_date:
            communications = communications.filter(created_at__gte=start_date)
        if end_date:
            communications = communications.filter(created_at__lt=end_date)
        communications_count = communications.count()

        # Communications by type
        communications_by_type = communications.values('communication_type').annotate(
            count=Count('id')
        )

        # Communications by outcome
        communications_by_outcome = communications.values('outcome').annotate(
            count=Count('id')
        )

        # Communications direction split
        outbound_sms = communications.filter(communication_type='sms', direction='outbound').count()
        outbound_calls = communications.filter(communication_type='call', direction='outbound').count()

        # Inbound messages don't have initiated_by set — count by property assignment
        inbound_comms = Communication.objects.filter(
            date_filter,
            direction='inbound',
            property__assigned_to=user,
        )
        inbound_sms = inbound_comms.filter(communication_type='sms').count()
        inbound_calls = inbound_comms.filter(communication_type='call').count()
        
        # Notes created
        notes_created = PropertyNote.objects.filter(created_by=user)
        if start_date:
            notes_created = notes_created.filter(created_at__gte=start_date)
        if end_date:
            notes_created = notes_created.filter(created_at__lt=end_date)
        notes_count = notes_created.count()
        
        # Property changes made
        changes_made = PropertyChangeLog.objects.filter(changed_by=user)
        if start_date:
            changes_made = changes_made.filter(created_at__gte=start_date)
        if end_date:
            changes_made = changes_made.filter(created_at__lt=end_date)
        changes_count = changes_made.count()
        
        # Recent activity (last 7 days)
        seven_days_ago = timezone.now() - timedelta(days=7)
        recent_properties = 0  # Can't track since created_by was removed
        recent_communications = communications.filter(created_at__gte=seven_days_ago).count()
        
        # Average properties per day (if date range provided)
        avg_per_day = None
        if start_date and end_date:
            days = (end_date - start_date).days + 1
            if days > 0:
                avg_per_day = round(properties_created_count / days, 2)
        
        # Get property IDs for each KPI category
        properties_created_ids = []  # Empty since we can't track creation
        properties_assigned_ids = list(properties_assigned.values_list('id', flat=True))
        
        # Get property IDs from communications (via property field)
        communications_property_ids = list(
            communications.filter(property__isnull=False).values_list('property_id', flat=True).distinct()
        )
        
        # Get property IDs from notes
        notes_property_ids = list(
            notes_created.values_list('property_id', flat=True).distinct()
        )
        
        # Calculate total outcomes count
        total_outcomes = sum(item['count'] for item in communications_by_outcome)
        
        user_id_val: int = user.id  # type: ignore[attr-defined]
        kpi_data.append({
            'user_id': user_id_val,
            'user_email': user.email,
            'user_name': user.get_full_name() or user.email,
            'user_role': user.profile.role if hasattr(user, 'profile') else 'member',
            'properties_created': {
                'total': properties_created_count,
                'by_date': properties_by_date,
                'by_status': properties_by_status,
                'recent_7_days': recent_properties,
                'avg_per_day': avg_per_day,
                'property_ids': properties_created_ids,
            },
            'properties_assigned': {
                'total': properties_assigned_count,
                'property_ids': properties_assigned_ids,
            },
            'communications': {
                'total': communications_count,
                'by_type': list(communications_by_type),
                'by_outcome': list(communications_by_outcome),
                'outbound_sms': outbound_sms,
                'inbound_sms': inbound_sms,
                'outbound_calls': outbound_calls,
                'inbound_calls': inbound_calls,
                'recent_7_days': recent_communications,
                'property_ids': communications_property_ids,
            },
            'outcomes': {
                'total': total_outcomes,
                'by_outcome': list(communications_by_outcome),
                'property_ids': communications_property_ids,
            },
            'notes_created': {
                'total': notes_count,
                'property_ids': notes_property_ids,
            },
            'property_changes': changes_count,
        })
    
    return kpi_data


def get_team_overview_kpis(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> Dict[str, Any]:
    """
    Get team-wide overview KPIs
    """
    date_filter = Q()
    if start_date:
        date_filter &= Q(created_at__gte=start_date)
    if end_date:
        date_filter &= Q(created_at__lt=end_date)
    
    # Total properties
    total_properties = Property.objects.filter(date_filter).count()
    
    # Properties by status
    properties_by_status = Property.objects.filter(date_filter).values('status').annotate(
        count=Count('id')
    )
    
    # Properties by user (who they're assigned to)
    # Note: created_by field was removed, so we use assigned_to instead
    # First get properties in date range, then count by assigned users
    properties_in_range = Property.objects.filter(date_filter)
    
    # Get all user IDs who have properties assigned in this range
    from django.db.models import Prefetch
    properties_with_users = properties_in_range.prefetch_related('assigned_to')
    
    # Count properties per user
    user_property_counts: Dict[int, Dict[str, Any]] = {}
    for prop in properties_with_users:
        for user in prop.assigned_to.all():
            if user.id not in user_property_counts:
                user_property_counts[user.id] = {
                    'assigned_to__email': user.email,
                    'assigned_to__first_name': user.first_name or '',
                    'assigned_to__last_name': user.last_name or '',
                    'count': 0
                }
            user_property_counts[user.id]['count'] += 1
    
    # Convert to list and sort by count
    properties_by_user = sorted(
        user_property_counts.values(),
        key=lambda x: x['count'],
        reverse=True
    )
    
    # Properties created over time (daily)
    properties_over_time = Property.objects.filter(date_filter).annotate(
        date=TruncDate('created_at')
    ).values('date').annotate(
        count=Count('id')
    ).order_by('date')
    
    # Total communications
    total_communications = Communication.objects.filter(date_filter).count()
    
    # Communications by type
    communications_by_type = Communication.objects.filter(date_filter).values(
        'communication_type'
    ).annotate(
        count=Count('id')
    )
    
    # Communications by direction and type
    communications_by_direction = list(
        Communication.objects.filter(date_filter).values('direction', 'communication_type').annotate(
            count=Count('id')
        )
    )
    # Rename 'communication_type' to 'type' for frontend consistency
    communications_by_direction = [
        {'direction': item['direction'], 'type': item['communication_type'], 'count': item['count']}
        for item in communications_by_direction
    ]

    # Total notes
    notes_date_filter = Q()
    if start_date:
        notes_date_filter &= Q(created_at__gte=start_date)
    if end_date:
        notes_date_filter &= Q(created_at__lt=end_date)
    total_notes = PropertyNote.objects.filter(notes_date_filter).count()

    # Active users (users who have assigned properties or initiated communications)
    # Note: created_by field was removed, so we use assigned_to instead
    active_users = User.objects.filter(
        Q(assigned_properties__isnull=False) | Q(communications__isnull=False)
    ).distinct().count()

    return {
        'total_properties': total_properties,
        'properties_by_status': list(properties_by_status),
        'properties_by_user': list(properties_by_user),
        'properties_over_time': list(properties_over_time),
        'total_communications': total_communications,
        'communications_by_type': list(communications_by_type),
        'communications_by_direction': communications_by_direction,
        'total_notes': total_notes,
        'active_users': active_users,
    }


def get_agent_activity_report(
    user_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 100,
) -> Dict[str, Any]:
    """
    Get agent activity report with per-user summaries, daily breakdown, and activity feed.
    Returns data for leaderboard, charts, and chronological feed table.
    """
    # Build date filters
    date_filter_comms = Q()
    date_filter_notes = Q()
    if start_date:
        date_filter_comms &= Q(created_at__gte=start_date)
        date_filter_notes &= Q(created_at__gte=start_date)
    if end_date:
        date_filter_comms &= Q(created_at__lt=end_date)
        date_filter_notes &= Q(created_at__lt=end_date)

    # User filter
    user_filter = Q()
    if user_id:
        user_filter = Q(id=user_id)

    users = User.objects.filter(user_filter).select_related('profile')

    # --- Per-user summaries (for leaderboard) ---
    summaries = []
    for user in users:
        comms = Communication.objects.filter(initiated_by=user).filter(date_filter_comms)
        outbound_sms = comms.filter(communication_type='sms', direction='outbound').count()
        outbound_calls = comms.filter(communication_type='call', direction='outbound').count()

        # Inbound messages don't have initiated_by set — count by property assignment
        inbound_comms = Communication.objects.filter(
            date_filter_comms,
            direction='inbound',
            property__assigned_to=user,
        )
        inbound_sms = inbound_comms.filter(communication_type='sms').count()
        inbound_calls = inbound_comms.filter(communication_type='call').count()

        total_sms = outbound_sms + inbound_sms
        total_calls = outbound_calls + inbound_calls
        notes_count = PropertyNote.objects.filter(created_by=user).filter(date_filter_notes).count()
        total = total_sms + total_calls + notes_count

        summaries.append({
            'user_id': user.id,
            'user_name': user.get_full_name() or user.email,
            'user_email': user.email,
            'summary': {
                'total_notes': notes_count,
                'outbound_sms': outbound_sms,
                'inbound_sms': inbound_sms,
                'total_sms': total_sms,
                'outbound_calls': outbound_calls,
                'inbound_calls': inbound_calls,
                'total_calls': total_calls,
                'total_actions': total,
            }
        })

    # Sort by total_actions descending for leaderboard
    summaries.sort(key=lambda x: x['summary']['total_actions'], reverse=True)

    # --- Daily breakdown (for charts) ---
    # Build user filter for comms/notes queries
    comms_user_filter = Q()
    notes_user_filter = Q()
    if user_id:
        comms_user_filter = Q(initiated_by_id=user_id)
        notes_user_filter = Q(created_by_id=user_id)

    def _empty_daily():
        return {'notes': 0, 'outbound_sms': 0, 'inbound_sms': 0, 'outbound_calls': 0, 'inbound_calls': 0}

    outbound_sms_daily = (
        Communication.objects
        .filter(comms_user_filter, date_filter_comms, communication_type='sms', direction='outbound')
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')
    )
    # Inbound messages don't have initiated_by — filter by property assignment
    inbound_user_filter = Q()
    if user_id:
        inbound_user_filter = Q(property__assigned_to__id=user_id)

    inbound_sms_daily = (
        Communication.objects
        .filter(inbound_user_filter, date_filter_comms, communication_type='sms', direction='inbound')
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')
    )
    outbound_call_daily = (
        Communication.objects
        .filter(comms_user_filter, date_filter_comms, communication_type='call', direction='outbound')
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')
    )
    inbound_call_daily = (
        Communication.objects
        .filter(inbound_user_filter, date_filter_comms, communication_type='call', direction='inbound')
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')
    )
    notes_daily = (
        PropertyNote.objects
        .filter(notes_user_filter, date_filter_notes)
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')
    )

    # Merge into single daily breakdown
    daily_map: Dict[str, Dict[str, int]] = {}
    for row in outbound_sms_daily:
        d = row['date'].isoformat()
        daily_map.setdefault(d, _empty_daily())
        daily_map[d]['outbound_sms'] = row['count']
    for row in inbound_sms_daily:
        d = row['date'].isoformat()
        daily_map.setdefault(d, _empty_daily())
        daily_map[d]['inbound_sms'] = row['count']
    for row in outbound_call_daily:
        d = row['date'].isoformat()
        daily_map.setdefault(d, _empty_daily())
        daily_map[d]['outbound_calls'] = row['count']
    for row in inbound_call_daily:
        d = row['date'].isoformat()
        daily_map.setdefault(d, _empty_daily())
        daily_map[d]['inbound_calls'] = row['count']
    for row in notes_daily:
        d = row['date'].isoformat()
        daily_map.setdefault(d, _empty_daily())
        daily_map[d]['notes'] = row['count']

    daily_breakdown = sorted(
        [{'date': d, **counts} for d, counts in daily_map.items()],
        key=lambda x: x['date']
    )

    # --- Activity feed (paginated, chronological) ---
    comms_qs = (
        Communication.objects
        .filter(comms_user_filter, date_filter_comms)
        .select_related('initiated_by', 'property', 'heir')
        .order_by('-created_at')
    )
    notes_qs = (
        PropertyNote.objects
        .filter(notes_user_filter, date_filter_notes)
        .select_related('created_by', 'property')
        .order_by('-created_at')
    )

    # Build unified feed items
    feed_items = []
    for comm in comms_qs:
        item: Dict[str, Any] = {
            'type': comm.communication_type,
            'id': comm.id,
            'timestamp': comm.created_at.isoformat(),
            'user_name': (comm.initiated_by.get_full_name() or comm.initiated_by.email) if comm.initiated_by else 'Unknown',
            'user_id': comm.initiated_by_id,
            'property_address': comm.property.property_address if comm.property else None,
            'property_id': comm.property_id,
            'heir_name': comm.heir.name if comm.heir else None,
            'details': {
                'direction': comm.direction,
                'to_number': comm.to_number,
                'status': comm.status,
                'outcome': comm.outcome,
            }
        }
        if comm.communication_type == 'sms':
            item['details']['message_preview'] = (comm.message or '')[:100]
        else:
            item['details']['call_duration'] = comm.call_duration
        feed_items.append(item)

    for note in notes_qs:
        feed_items.append({
            'type': 'note',
            'id': note.id,
            'timestamp': note.created_at.isoformat(),
            'user_name': (note.created_by.get_full_name() or note.created_by.email) if note.created_by else 'Unknown',
            'user_id': note.created_by_id,
            'property_address': note.property.property_address if note.property else None,
            'property_id': note.property_id,
            'heir_name': None,
            'details': {
                'content_preview': (note.content or '')[:100],
                'has_image': bool(note.image),
            }
        })

    # --- Login/logout activity ---
    login_user_filter = Q()
    login_date_filter = Q()
    if user_id:
        login_user_filter = Q(user_id=user_id)
    if start_date:
        login_date_filter &= Q(timestamp__gte=start_date)
    if end_date:
        login_date_filter &= Q(timestamp__lt=end_date)

    login_logs = (
        ActivityLog.objects
        .filter(login_user_filter, login_date_filter, action_type__in=['login', 'logout', 'idle_logout'])
        .select_related('user')
        .order_by('-timestamp')
    )

    # Per-user session summary
    session_map: Dict[int, Dict[str, Any]] = {}
    for log in login_logs:
        if not log.user:
            continue
        uid = log.user_id
        if uid not in session_map:
            session_map[uid] = {
                'user_id': uid,
                'user_name': log.user.get_full_name() or log.user.email,
                'total_logins': 0,
                'total_logouts': 0,
                'total_idle_logouts': 0,
            }
        if log.action_type == 'login':
            session_map[uid]['total_logins'] += 1
        elif log.action_type == 'logout':
            session_map[uid]['total_logouts'] += 1
        elif log.action_type == 'idle_logout':
            session_map[uid]['total_idle_logouts'] += 1

    # Chronological events (most recent first, capped at 200)
    login_events = []
    for log in login_logs[:200]:
        login_events.append({
            'user_id': log.user_id,
            'user_name': (log.user.get_full_name() or log.user.email) if log.user else 'Unknown',
            'action_type': log.action_type,
            'timestamp': log.timestamp.isoformat(),
            'ip_address': log.ip_address or '',
            'user_agent': log.user_agent or '',
        })

    login_activity = {
        'sessions': sorted(session_map.values(), key=lambda x: x['total_logins'], reverse=True),
        'events': login_events,
    }

    # Add login events to activity feed
    for log in login_logs:
        if not log.user:
            continue
        feed_items.append({
            'type': 'login',
            'id': log.id,
            'timestamp': log.timestamp.isoformat(),
            'user_name': log.user.get_full_name() or log.user.email,
            'user_id': log.user_id,
            'property_address': None,
            'property_id': None,
            'heir_name': None,
            'details': {
                'action_type': log.action_type,
                'ip_address': log.ip_address or '',
                'user_agent': log.user_agent or '',
            }
        })

    # Sort by timestamp descending
    feed_items.sort(key=lambda x: x['timestamp'], reverse=True)

    # Paginate
    total_items = len(feed_items)
    total_pages = max(1, (total_items + page_size - 1) // page_size)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_feed = feed_items[start_idx:end_idx]

    return {
        'summaries': summaries,
        'daily_breakdown': daily_breakdown,
        'login_activity': login_activity,
        'activity_feed': paginated_feed,
        'pagination': {
            'page': page,
            'page_size': page_size,
            'total_items': total_items,
            'total_pages': total_pages,
        }
    }

