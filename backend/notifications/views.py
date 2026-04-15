"""
Views for notifications app.
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.request import Request
from django.utils import timezone
from typing import Optional
from .models import Notification, NotificationSettings
from .serializers import NotificationSerializer, NotificationSettingsSerializer
from .services.notification_service import get_or_create_notification_settings
from .websocket_helpers import send_notification_count_update


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_notifications(request: Request) -> Response:
    """Get all notifications for the current user"""
    notifications = Notification.objects.filter(user=request.user)
    
    # Filter by read status if specified
    is_read = request.query_params.get('is_read', None)
    if is_read is not None:
        is_read_bool = is_read.lower() == 'true' or is_read == '1'
        notifications = notifications.filter(is_read=is_read_bool)
    
    # Limit results if specified
    limit = request.query_params.get('limit', None)
    if limit:
        try:
            notifications = notifications[:int(limit)]
        except ValueError:
            pass
    
    serializer = NotificationSerializer(notifications, many=True)
    return Response({
        'results': serializer.data,
        'unread_count': Notification.objects.filter(user=request.user, is_read=False).count()
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_notification_count(request: Request) -> Response:
    """Get the count of unread notifications for the current user"""
    unread_count = Notification.objects.filter(user=request.user, is_read=False).count()
    total_count = Notification.objects.filter(user=request.user).count()
    return Response({
        'unread_count': unread_count,
        'total_count': total_count
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request: Request, notification_id: int) -> Response:
    """Mark a specific notification as read"""
    try:
        notification = Notification.objects.get(id=notification_id, user=request.user)
        notification.mark_as_read()
        return Response({
            'success': True,
            'message': 'Notification marked as read'
        })
    except Notification.DoesNotExist:
        return Response({
            'error': 'Notification not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request: Request) -> Response:
    """Mark all notifications as read for the current user"""
    updated = Notification.objects.filter(user=request.user, is_read=False).update(
        is_read=True,
        read_at=timezone.now()
    )
    # Send WebSocket update
    try:
        send_notification_count_update(request.user)
    except Exception:
        pass
    return Response({
        'success': True,
        'message': f'{updated} notifications marked as read'
    })


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_notification(request: Request, notification_id: int) -> Response:
    """Delete a specific notification"""
    try:
        notification = Notification.objects.get(id=notification_id, user=request.user)
        was_unread = not notification.is_read
        notification.delete()
        # Send WebSocket update if it was unread
        if was_unread:
            try:
                send_notification_count_update(request.user)
            except Exception:
                pass
        return Response({
            'success': True,
            'message': 'Notification deleted'
        })
    except Notification.DoesNotExist:
        return Response({
            'error': 'Notification not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_notification_settings(request: Request) -> Response:
    """Get notification settings for the current user"""
    settings = get_or_create_notification_settings(request.user)
    serializer = NotificationSettingsSerializer(settings)
    return Response(serializer.data)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_notification_settings(request: Request) -> Response:
    """Update notification settings for the current user"""
    settings = get_or_create_notification_settings(request.user)
    serializer = NotificationSettingsSerializer(settings, data=request.data, partial=True)
    
    if serializer.is_valid():
        serializer.save()
        return Response({
            'success': True,
            'message': 'Notification settings updated',
            'data': serializer.data
        })
    return Response({
        'error': 'Invalid data',
        'details': serializer.errors
    }, status=status.HTTP_400_BAD_REQUEST)
