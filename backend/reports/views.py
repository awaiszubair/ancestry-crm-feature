"""
Views for reports app.
"""
import logging
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework import status
from datetime import datetime, date, timedelta
from typing import Optional, Union, Dict, Any, List
from properties.models import Property
from properties.serializers import PropertySerializer
from users.permissions import IsAdminUser
from .selectors import get_user_kpis, get_team_overview_kpis, get_agent_activity_report

logger = logging.getLogger(__name__)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_reports(request: Request) -> Response:
    """
    Get comprehensive KPI reports for admin dashboard
    Supports filtering by user, date range, and report type
    """
    # Get query parameters
    user_id = request.query_params.get('user_id', None)
    start_date = request.query_params.get('start_date', None)
    end_date = request.query_params.get('end_date', None)
    report_type_raw = request.query_params.get('type', 'user_kpis')
    # Normalize report_type: handle spaces, underscores, and case variations
    report_type = report_type_raw.strip().lower().replace(' ', '_')
    if report_type not in ['user_kpis', 'team_overview', 'agent_activity']:
        # Default to agent_activity if invalid type provided
        logger.warning(f'Invalid report_type "{report_type_raw}", defaulting to "agent_activity"')
        report_type = 'agent_activity'
    
    # Parse dates
    parsed_start_date: Optional[date] = None
    parsed_end_date: Optional[date] = None
    
    if start_date:
        try:
            parsed_start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        except ValueError:
            return Response({'error': 'Invalid start_date format. Use YYYY-MM-DD'}, status=status.HTTP_400_BAD_REQUEST)
    
    if end_date:
        try:
            # Add 1 day so selectors can use __lt for exclusive upper bound,
            # correctly including all records on the selected end date.
            parsed_end_date = datetime.strptime(end_date, '%Y-%m-%d').date() + timedelta(days=1)
        except ValueError:
            return Response({'error': 'Invalid end_date format. Use YYYY-MM-DD'}, status=status.HTTP_400_BAD_REQUEST)

    # Parse user_id
    parsed_user_id: Optional[int] = None
    if user_id:
        try:
            parsed_user_id = int(user_id)
        except ValueError:
            return Response({'error': 'Invalid user_id'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Parse pagination params for agent_activity
    page = 1
    page_size = 100
    if report_type == 'agent_activity':
        try:
            page = int(request.query_params.get('page', '1'))
        except ValueError:
            page = 1
        try:
            page_size = int(request.query_params.get('page_size', '100'))
        except ValueError:
            page_size = 100

    try:
        # Use Union type since user_kpis returns List and team_overview returns Dict
        kpi_data: Union[Dict[str, Any], List[Dict[str, Any]]]
        if report_type == 'agent_activity':
            result = get_agent_activity_report(
                user_id=parsed_user_id,
                start_date=parsed_start_date,
                end_date=parsed_end_date,
                page=page,
                page_size=page_size,
            )
            return Response({
                'success': True,
                'report_type': report_type,
                'filters': {
                    'user_id': parsed_user_id,
                    'start_date': start_date,
                    'end_date': end_date,
                },
                'data': {
                    'summaries': result['summaries'],
                    'daily_breakdown': result['daily_breakdown'],
                    'login_activity': result['login_activity'],
                },
                'activity_feed': result['activity_feed'],
                'pagination': result['pagination'],
            })
        elif report_type == 'team_overview':
            kpi_data = get_team_overview_kpis(
                start_date=parsed_start_date,
                end_date=parsed_end_date
            )
        else:  # user_kpis
            # For user_kpis, return the list directly (frontend expects an array)
            kpi_data = get_user_kpis(
                user_id=parsed_user_id,
                start_date=parsed_start_date,
                end_date=parsed_end_date
            ) or []

        return Response({
            'success': True,
            'report_type': report_type,
            'filters': {
                'user_id': parsed_user_id,
                'start_date': start_date,
                'end_date': end_date,
            },
            'data': kpi_data
        })
        
    except Exception as e:
        logger.exception(f'Error fetching reports: report_type={report_type}, user_id={parsed_user_id}, start_date={start_date}, end_date={end_date}')
        return Response({
            'error': 'An error occurred while fetching reports',
            'detail': str(e) if logger.level <= logging.DEBUG else None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_kpi_properties(request: Request) -> Response:
    """
    Get property details for a specific KPI category
    Query params: user_id, kpi_type, start_date, end_date
    kpi_type options: 'properties_created', 'properties_assigned', 'communications', 'outcomes', 'notes_created'
    """
    # Get query parameters
    user_id = request.query_params.get('user_id', None)
    kpi_type = request.query_params.get('kpi_type', None)
    start_date = request.query_params.get('start_date', None)
    end_date = request.query_params.get('end_date', None)
    
    if not user_id or not kpi_type:
        return Response(
            {'error': 'user_id and kpi_type are required'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Parse dates
    parsed_start_date: Optional[date] = None
    parsed_end_date: Optional[date] = None
    
    if start_date:
        try:
            parsed_start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        except ValueError:
            return Response({'error': 'Invalid start_date format. Use YYYY-MM-DD'}, status=status.HTTP_400_BAD_REQUEST)
    
    if end_date:
        try:
            parsed_end_date = datetime.strptime(end_date, '%Y-%m-%d').date() + timedelta(days=1)
        except ValueError:
            return Response({'error': 'Invalid end_date format. Use YYYY-MM-DD'}, status=status.HTTP_400_BAD_REQUEST)

    # Parse user_id
    try:
        parsed_user_id = int(user_id)
    except ValueError:
        return Response({'error': 'Invalid user_id'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        # Get KPI data to extract property IDs
        kpi_data = get_user_kpis(
            user_id=parsed_user_id,
            start_date=parsed_start_date,
            end_date=parsed_end_date
        )
        
        if not kpi_data or len(kpi_data) == 0:
            return Response({
                'success': True,
                'properties': [],
                'count': 0
            })
        
        user_kpi = kpi_data[0]  # Get first (and only) user's KPI data
        
        # Get property IDs based on KPI type
        property_ids: List[int] = []
        if kpi_type == 'properties_created':
            property_ids = user_kpi.get('properties_created', {}).get('property_ids', [])
        elif kpi_type == 'properties_assigned':
            property_ids = user_kpi.get('properties_assigned', {}).get('property_ids', [])
        elif kpi_type == 'communications':
            property_ids = user_kpi.get('communications', {}).get('property_ids', [])
        elif kpi_type == 'outcomes':
            property_ids = user_kpi.get('outcomes', {}).get('property_ids', [])
        elif kpi_type == 'notes_created':
            property_ids = user_kpi.get('notes_created', {}).get('property_ids', [])
        else:
            return Response(
                {'error': f'Invalid kpi_type: {kpi_type}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Fetch properties
        properties = Property.objects.filter(id__in=property_ids).order_by('-created_at')
        serializer = PropertySerializer(properties, many=True)
        
        return Response({
            'success': True,
            'kpi_type': kpi_type,
            'properties': serializer.data,
            'count': len(property_ids)
        })
        
    except Exception as e:
        logger.exception(f'Error fetching KPI properties: user_id={user_id}, kpi_type={kpi_type}, start_date={start_date}, end_date={end_date}')
        return Response({
            'error': 'An error occurred while fetching KPI properties',
            'detail': str(e) if logger.level <= logging.DEBUG else None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
