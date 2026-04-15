"""
Views for communications app.
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework import status
from django.utils import timezone
from typing import Optional, Tuple, Any
from django.contrib.auth.models import User
from .models import Communication
from .serializers import CommunicationSerializer
from properties.models import Property
from heirs.models import Heir
from platform_settings.models import ApiConfiguration
from .providers import get_communication_provider
from ai_messages.helper.auto_response_helper import send_auto_response
from .websocket_helpers import send_communication_count_update
from drf_spectacular.utils import extend_schema
from .providers.dropcowboy_provider import DropCowboyProvider
from .helper.template_helper import safe_format_message
import os
import re


def _get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None


def normalize_phone_number(phone: str) -> str:
    """Normalize phone number to E.164 format for consistent matching"""
    if not phone:
        return ''
    # Remove all non-digit characters except +
    normalized = re.sub(r'[^\d+]', '', phone.strip())
    # If it doesn't start with +, assume US number and add +1
    if not normalized.startswith('+'):
        # Remove leading 1 if present
        if normalized.startswith('1') and len(normalized) == 11:
            normalized = normalized[1:]
        normalized = '+1' + normalized
    return normalized


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_sms(request: Request) -> Response:
    """Send an SMS to a phone number"""
    to_number = request.data.get('to_number')
    message = request.data.get('message')
    property_id = request.data.get('property_id')
    heir_id = request.data.get('heir_id')
    
    if not to_number:
        return Response({'error': 'Phone number is required'}, status=status.HTTP_400_BAD_REQUEST)
    if not message:
        return Response({'error': 'Message is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Get communication provider
    provider = get_communication_provider()
    if not provider:
        return Response({
            'error': 'Communication provider not configured. Please configure Twilio or CloudTalk in Settings.'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    from_number = provider.get_phone_number()
    # Phone number is optional for CloudTalk (uses account default), required for Twilio
    if not from_number and provider.get_provider_name() == 'twilio':
        return Response({
            'error': f'{provider.get_provider_name().title()} phone number not configured'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Normalize phone number
    to_number = to_number.strip()
    if not to_number.startswith('+'):
        # Assume US number if no country code
        to_number = '+1' + to_number.replace('-', '').replace(' ', '').replace('(', '').replace(')', '')
    
    try:
        # Get property and heir if provided
        property_obj = None
        heir_obj = None
        
        if property_id:
            try:
                property_obj = Property.objects.get(id=property_id)
            except Property.DoesNotExist:
                pass
        
        if heir_id:
            try:
                heir_obj = Heir.objects.get(id=heir_id)
                if not property_obj and heir_obj.property:
                    property_obj = heir_obj.property
            except Heir.DoesNotExist:
                pass
        
        # Send SMS via provider (from_number can be None for CloudTalk)
        result = provider.send_sms(to_number, message, from_number)
        
        # Handle error case first
        if not result['success']:
            return Response({
                'success': False,
                'error': result.get('error', 'SMS send failed'),
                'responseData': {
                    'success': 'false',
                    'data': result.get('error', 'SMS send failed')
                }
            }, status=status.HTTP_200_OK)
        
        # Create communication record for successful sends (ALWAYS create, regardless of provider)
        try:
            communication = Communication.objects.create(
                property=property_obj,
                heir=heir_obj,
                communication_type='sms',
                direction='outbound',
                from_number=from_number or '',
                to_number=to_number,
                message=message,
                status='delivered',  # Set status to delivered
                outcome='successful',  # Set outcome to successful instead of pending
                provider=provider.get_provider_name(),
                provider_sid=result['provider_sid'],
                twilio_sid=result['provider_sid'],  # Keep for backward compatibility
                initiated_by=request.user
            )
            
            # Update heir contact status if heir is linked
            if heir_obj:
                heir_obj.contact_status = 'attempted'
                heir_obj.last_contacted_at = timezone.now()
                heir_obj.save()
        except Exception as db_error:
            # If database save fails, still return success for SMS send but log the error
            # This ensures the SMS was sent even if we can't save the record
            return Response({
                'success': True,
                'error': f'SMS sent but failed to save record: {str(db_error)}',
                'responseData': {
                    'success': 'true',
                    'data': 'SMS sent successfully but record save failed'
                }
            }, status=status.HTTP_200_OK)
        
        # Extract country code for response
        country_code = ''
        if to_number.startswith('+'):
            remaining = to_number[1:]
            if remaining.startswith('1') and len(remaining) == 10:
                country_code = '1'
            elif len(remaining) >= 2:
                country_code = remaining[:2] if remaining[:2] in ['44', '33', '49', '39', '34', '31', '32', '41', '43', '45', '46', '47', '48', '90', '91', '81', '82', '86', '61', '64', '27', '55', '52', '54'] else remaining[:1]
        
        # Format data string as expected
        data_string = f"{{'recipient': '{to_number}','message': '{message}','sender': '{from_number or ''}','country_code': '{country_code}'}}"
        
        # Serialize the communication for the response
        serializer = CommunicationSerializer(communication)
        
        return Response({
            'success': True,
            'message': 'SMS sent successfully',
            'communication': serializer.data,
            'communication_id': communication.id,  # type: ignore[attr-defined]
            'provider_sid': result['provider_sid'],
            'provider': provider.get_provider_name(),
            'responseData': {
                'success': 'true',
                'data': data_string
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        # Log the failed attempt
        if property_id or heir_id:
            try:
                property_obj = Property.objects.get(id=property_id) if property_id else None
                heir_obj = Heir.objects.get(id=heir_id) if heir_id else None
                Communication.objects.create(
                    property=property_obj,
                    heir=heir_obj,
                    communication_type='sms',
                    direction='outbound',
                    from_number=from_number or '',
                    to_number=to_number,
                    message=message,
                    status='failed',
                    outcome_notes=str(e),
                    initiated_by=request.user
                )
            except Exception:
                pass
        return Response({'error': f'Failed to send SMS: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def make_call(request: Request) -> Response:
    """Initiate a phone call"""
    to_number = request.data.get('to_number')
    property_id = request.data.get('property_id')
    heir_id = request.data.get('heir_id')
    
    if not to_number:
        return Response({'error': 'Phone number is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Get communication provider
    provider = get_communication_provider()
    if not provider:
        return Response({
            'error': 'Communication provider not configured. Please configure Twilio or CloudTalk in Settings.'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    from_number = provider.get_phone_number()
    if not from_number:
        return Response({
            'error': f'{provider.get_provider_name().title()} phone number not configured'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Normalize phone number
    to_number = to_number.strip()
    if not to_number.startswith('+'):
        to_number = '+1' + to_number.replace('-', '').replace(' ', '').replace('(', '').replace(')', '')
    
    try:
        # Get property and heir if provided
        property_obj = None
        heir_obj = None
        
        if property_id:
            try:
                property_obj = Property.objects.get(id=property_id)
            except Property.DoesNotExist:
                pass
        
        if heir_id:
            try:
                heir_obj = Heir.objects.get(id=heir_id)
                if not property_obj and heir_obj.property:
                    property_obj = heir_obj.property
            except Heir.DoesNotExist:
                pass
        
        # Get current user for CloudTalk agent matching
        user = _get_user_from_request(request)
        
        # Make the call via provider
        result = provider.make_call(to_number, from_number, user=user)
        
        if not result['success']:
            return Response({'error': result['error']}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        # Create communication record
        communication = Communication.objects.create(
            property=property_obj,
            heir=heir_obj,
            communication_type='call',
            direction='outbound',
            from_number=from_number,
            to_number=to_number,
            status='initiated',
            provider=provider.get_provider_name(),
            provider_sid=result['provider_sid'],
            twilio_sid=result['provider_sid'],  # Keep for backward compatibility
            initiated_by=request.user
        )
        
        # Update heir contact status if heir is linked
        if heir_obj:
            heir_obj.contact_status = 'attempted'
            heir_obj.last_contacted_at = timezone.now()
            heir_obj.save()
        
        serializer = CommunicationSerializer(communication)
        return Response({
            'success': True,
            'message': 'Call initiated successfully',
            'communication': serializer.data,
            'provider_sid': result['provider_sid'],
            'provider': provider.get_provider_name(),
            'communication_id': communication.id  # type: ignore[attr-defined]
        })
        
    except Exception as e:
        return Response({'error': f'Failed to initiate call: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_communications(request: Request) -> Response:
    """Get communication history with filtering and pagination"""
    property_id = request.query_params.get('property_id')
    heir_id = request.query_params.get('heir_id')
    communication_type = request.query_params.get('type')
    limit = int(request.query_params.get('limit', 50))
    offset = int(request.query_params.get('offset', 0))

    queryset = Communication.objects.all()

    if property_id:
        queryset = queryset.filter(property_id=property_id)
    if heir_id:
        queryset = queryset.filter(heir_id=heir_id)
    if communication_type:
        queryset = queryset.filter(communication_type=communication_type)

    queryset = queryset.order_by('-created_at')
    total_count = queryset.count()
    results = queryset[offset:offset + limit]

    serializer = CommunicationSerializer(results, many=True)
    next_offset = offset + limit
    return Response({
        'results': serializer.data,
        'count': len(serializer.data),
        'total_count': total_count,
        'has_more': next_offset < total_count,
        'next_offset': next_offset,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_unread_sms_count(request: Request) -> Response:
    """Get count of unread inbound SMS messages (inbound messages since last viewed)"""
    from datetime import timedelta
    from django.utils.dateparse import parse_datetime
    
    # Get last viewed timestamp from query params (ISO format)
    last_viewed_str = request.query_params.get('since')
    
    if last_viewed_str:
        try:
            last_viewed = parse_datetime(last_viewed_str)
            if last_viewed:
                # Use provided timestamp
                cutoff_time = last_viewed
            else:
                # Fallback to 24 hours if parsing fails
                cutoff_time = timezone.now() - timedelta(hours=24)
        except (ValueError, TypeError):
            # Fallback to 24 hours if parsing fails
            cutoff_time = timezone.now() - timedelta(hours=24)
    else:
        # Default to last 24 hours if no timestamp provided
        cutoff_time = timezone.now() - timedelta(hours=24)
    
    unread_count = Communication.objects.filter(
        direction='inbound',
        communication_type='sms',
        created_at__gte=cutoff_time
    ).count()
    
    return Response({
        'unread_count': unread_count,
        'cutoff_time': cutoff_time.isoformat()
    })


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_communication_outcome(request: Request, communication_id: int) -> Response:
    """Update the outcome of a communication"""
    try:
        communication = Communication.objects.get(id=communication_id)
    except Communication.DoesNotExist:
        return Response({'error': 'Communication not found'}, status=status.HTTP_404_NOT_FOUND)
    
    outcome = request.data.get('outcome')
    outcome_notes = request.data.get('outcome_notes')
    
    valid_outcomes = [choice[0] for choice in Communication.OUTCOME_CHOICES]
    if outcome and outcome not in valid_outcomes:
        return Response({'error': f'Invalid outcome. Must be one of: {valid_outcomes}'}, status=status.HTTP_400_BAD_REQUEST)
    
    if outcome:
        communication.outcome = outcome
    if outcome_notes is not None:
        communication.outcome_notes = outcome_notes
    
    communication.save()
    
    # Update heir contact status based on outcome if heir is linked
    if communication.heir:
        heir = communication.heir
        old_status = heir.contact_status
        
        if outcome == 'successful' or outcome == 'interested':
            heir.contact_status = 'responsive'
        elif outcome == 'not_interested':
            heir.contact_status = 'not_responsive'
        elif outcome == 'wrong_number':
            heir.contact_status = 'wrong_number'
        elif outcome == 'do_not_contact':
            heir.contact_status = 'do_not_contact'
        elif outcome in ['no_response', 'voicemail']:
            heir.contact_status = 'attempted'
        else:
            heir.contact_status = 'contacted'
        
        status_changed = old_status != heir.contact_status
        heir.save()
        
        # Send notifications if status changed
        if status_changed:
            from notifications.services.notification_service import create_notification
            property_obj = heir.property
            assigned_users = property_obj.assigned_to.all()
            current_user = request.user if request.user.is_authenticated else None
            
            if current_user and isinstance(current_user, User):
                status_display = heir.get_contact_status_display()  # type: ignore[attr-defined]
                
                # Get property owner name for notification message
                property_owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or property_obj.property_address or 'Unknown Property'
                
                # Send notification to all assigned users (excluding the one who made the change)
                for assigned_user in assigned_users:
                    if assigned_user.id != current_user.id:
                        create_notification(
                            user=assigned_user,
                            notification_type='heir_status_changed',
                            title='Heir Status Changed',
                            message=f'Heir "{heir.name}" status changed to "{status_display}" for property: {property_owner_name}',
                            property_obj=property_obj,
                            created_by=current_user
                        )
    
    serializer = CommunicationSerializer(communication)
    return Response({
        'success': True,
        'communication': serializer.data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_twilio_config_status(request: Request) -> Response:
    """Check if communication provider is properly configured"""
    try:
        from .providers.twilio_provider import TwilioProvider
        from .providers.cloudtalk_provider import CloudTalkProvider
        
        config = ApiConfiguration.objects.first()
        
        if not config:
            return Response({
                'is_configured': False,
                'provider': 'none',
                'error': 'No API configuration found'
            })
        
        provider_name = getattr(config, 'communication_provider', 'twilio') or 'twilio'
        
        # Check if the selected provider is configured
        is_configured = False
        if provider_name == 'twilio':
            twilio_provider = TwilioProvider(config)
            is_configured = twilio_provider.is_configured()
        elif provider_name == 'cloudtalk':
            cloudtalk_provider = CloudTalkProvider(config)
            is_configured = cloudtalk_provider.is_configured()
        
        response_data = {
            'is_configured': is_configured,  # Frontend expects 'is_configured'
            'configured': is_configured,  # Keep for backward compatibility
            'provider': provider_name,
            'provider_name': provider_name,
        }
        
        # Add provider-specific fields
        if provider_name == 'twilio':
            response_data.update({
                'has_account_sid': bool(config.twilio_account_sid),
                'has_auth_token': bool(config.twilio_auth_token),
                'has_phone_number': bool(config.twilio_phone_number)
            })
        elif provider_name == 'cloudtalk':
            response_data.update({
                'has_api_id': bool(config.cloudtalk_api_id),
                'has_api_key': bool(config.cloudtalk_api_key),
                'has_phone_number': bool(config.cloudtalk_phone_number)
            })
        
        return Response(response_data)
    except Exception as e:
        import traceback
        return Response({
            'is_configured': False,
            'provider': 'none',
            'error': f'Error checking config: {str(e)}',
            'traceback': traceback.format_exc()[:500] if getattr(request.user, 'is_superuser', False) else None
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([AllowAny])  # Allow unauthenticated access, but we'll check token
def inbound_sms_webhook(request: Request) -> Response:
    """
    Webhook endpoint to receive inbound SMS messages.
    Protected by token authentication.
    
    Expected payload:
    {
        "sender": "+1234567890",
        "recipient": "+0987654321",
        "text": "Message content"
    }
    
    Token should be passed in the Authorization header: Authorization: Bearer Y52SZaSjHh6RA7X34Qfv
    Or as X-Webhook-Token header: X-Webhook-Token: Y52SZaSjHh6RA7X34Qfv
    """
    # Validate token from header (preferred) or fallback to query/body
    token = None
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        token = auth_header.replace('Bearer ', '').strip()
    else:
        token = request.headers.get('X-Webhook-Token') or request.GET.get('token') or request.data.get('token')
    
    expected_token = os.environ.get('SMS_WEBHOOK_TOKEN', 'Y52SZaSjHh6RA7X34Qfv')
    
    if not token or token != expected_token:
        return Response(
            {'error': 'Invalid or missing token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    # Get message data
    sender = request.data.get('sender')
    recipient = request.data.get('recipient')
    text = request.data.get('text')
    
    if not sender or not recipient or not text:
        return Response(
            {'error': 'Missing required fields: sender, recipient, and text are required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        # Normalize phone numbers
        sender_normalized = normalize_phone_number(sender)
        recipient_normalized = normalize_phone_number(recipient)
        
        # Find the heir by matching phone number
        # Try to find heir with matching phone number
        heir = None
        property_obj = None
        
        # Search for heir with matching phone number
        # First check phone_numbers (new system)
        from heirs.models import HeirPhoneNumber
        phone_number_matches = HeirPhoneNumber.objects.filter(
            phone__isnull=False
        ).exclude(phone='').select_related('heir')
        for pn in phone_number_matches:
            if normalize_phone_number(pn.phone) == sender_normalized:
                heir = pn.heir
                property_obj = pn.heir.property
                break
        
        # Fallback to legacy phone field
        if not heir:
            heirs = Heir.objects.filter(phone__isnull=False).exclude(phone='')
            for h in heirs:
                if h.phone and normalize_phone_number(h.phone) == sender_normalized:
                    heir = h
                    property_obj = h.property
                    break
        
        # If no heir found, try to find by existing communication thread
        # Look for most recent outbound communication to this sender
        if not heir:
            recent_comm = Communication.objects.filter(
                to_number__icontains=sender_normalized.replace('+', ''),
                direction='outbound',
                communication_type='sms'
            ).order_by('-created_at').first()
            
            if recent_comm:
                heir = recent_comm.heir
                property_obj = recent_comm.property
        
        # Get communication provider to determine which provider this came from
        provider = get_communication_provider()
        provider_name = None
        if provider:
            try:
                provider_name = provider.get_provider_name()
            except Exception:
                provider_name = 'unknown'
        else:
            provider_name = 'unknown'
        
        # Determine our phone number (recipient) - use provider's number if available, otherwise use recipient from webhook
        to_number = recipient_normalized
        if provider:
            try:
                provider_phone = provider.get_phone_number()
                if provider_phone:
                    to_number = normalize_phone_number(provider_phone)
            except Exception:
                pass
        
        # Create inbound communication record
        communication = Communication.objects.create(
            property=property_obj,
            heir=heir,
            communication_type='sms',
            direction='inbound',
            from_number=sender_normalized,  # The person who sent the message (heir)
            to_number=to_number,  # Our number (recipient)
            message=text,
            status='delivered',  # Inbound messages are considered delivered
            outcome='successful',  # Inbound messages are successfully received (displays as "Delivered")
            provider=provider_name,
            initiated_by=None  # Inbound messages don't have an initiator
        )
        
        # Send WebSocket update for new inbound message
        try:
            send_communication_count_update()
        except Exception:
            pass

        # Create notification for incoming SMS
        try:
            from notifications.services.notification_service import create_notification
            heir_name = heir.name if heir else sender_normalized
            property_owner_name = ''
            if property_obj:
                property_owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or property_obj.property_address or 'Unknown Property'

            # Notify all assigned users on the property, or all active users if no property
            if property_obj:
                notify_users = property_obj.assigned_to.all()
            else:
                notify_users = User.objects.filter(is_active=True)

            for notify_user in notify_users:
                msg = f'New SMS from {heir_name}'
                if property_owner_name:
                    msg += f' on property: {property_owner_name}'
                create_notification(
                    user=notify_user,
                    notification_type='sms_received',
                    title='New SMS Received',
                    message=msg,
                    property_obj=property_obj,
                    created_by=None
                )
        except Exception:
            pass

        # Update heir contact status if heir is linked
        if heir:
            old_status = heir.contact_status
            heir.contact_status = 'responsive'  # They responded, so they're responsive
            heir.last_contacted_at = timezone.now()
            status_changed = old_status != heir.contact_status
            heir.save()
            
            # Send notifications if status changed
            if status_changed:
                from notifications.services.notification_service import create_notification
                property_obj = heir.property
                assigned_users = property_obj.assigned_to.all()
                status_display = heir.get_contact_status_display()  # type: ignore[attr-defined]
                
                # Get property owner name for notification message
                property_owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or property_obj.property_address or 'Unknown Property'
                
                # Send notification to all assigned users
                for assigned_user in assigned_users:
                    create_notification(
                        user=assigned_user,
                        notification_type='heir_status_changed',
                        title='Heir Status Changed',
                        message=f'Heir "{heir.name}" status changed to "{status_display}" for property: {property_owner_name}',
                        property_obj=property_obj,
                        created_by=None  # System/AI triggered
                    )
        
        # Auto-respond to the message using AI (if enabled)
        auto_response_sent = False
        if heir and property_obj:
            # Check if auto-response is enabled
            config = ApiConfiguration.objects.first()
            if config and getattr(config, 'ai_auto_response_enabled', False):
                try:
                    auto_response_sent = send_auto_response(heir, property_obj, text, sender_normalized, to_number, provider)
                except Exception as auto_response_error:
                    # Log error but don't fail the webhook
                    print(f"Error sending auto-response: {str(auto_response_error)}")
        
        serializer = CommunicationSerializer(communication)
        return Response({
            'success': True,
            'message': 'Inbound SMS received and recorded',
            'communication': serializer.data,
            'auto_response_sent': auto_response_sent
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        # Log the error but don't expose internal details
        print(f"Error processing inbound SMS webhook: {str(e)}")
        return Response(
            {'error': 'Failed to process inbound SMS'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@extend_schema(
    summary="Send Bulk AI Voicemails",
    description="Processes dynamic AI Text-to-Speech voicemails via Drop Cowboy for multiple heirs.",
    request={
        'application/json': {
            'type': 'object',
            'properties': {
                'heir_ids': {'type': 'array', 'items': {'type': 'integer'}},
                'voice_id': {'type': 'string'},
                'message_template': {'type': 'string', 'description': 'Template with variables like {name}, {property_address}'}
            },
            'required': ['heir_ids', 'voice_id', 'message_template']
        }
    },
    responses={
        200: {"description": "Results of bulk drop"},
        400: {"description": "Invalid request data"}
    }
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_bulk_ai_voicemails(request: Request) -> Response:
    """
    POST /api/communications/bulk-ai-voicemail/
    """
    heir_ids = request.data.get('heir_ids', [])
    voice_id = request.data.get('voice_id')
    message_template = request.data.get('message_template')

    if not all([heir_ids, voice_id, message_template]):
        return Response(
            {"error": "heir_ids, voice_id, and message_template are required."}, 
            status=status.HTTP_400_BAD_REQUEST
        )

    heirs = Heir.objects.filter(id__in=heir_ids).select_related('property')
    provider = DropCowboyProvider()
    
    if not provider.is_configured():
        return Response(
            {"error": "Drop Cowboy credentials are not configured in the server environment."}, 
            status=status.HTTP_400_BAD_REQUEST
        )

    results = {"success_count": 0, "failed_count": 0, "details": []}

    for heir in heirs:
        # Get valid phone numbers
        valid_phones = heir.get_valid_phone_numbers()
        if not valid_phones:
            results["failed_count"] += 1
            results["details"].append({"heir": heir.name, "error": "No valid phone number"})
            continue
            
        target_phone = valid_phones[0]

        # Inject the dynamic variables
        personalized_script = safe_format_message(
            template=message_template,
            name=heir.name,
            relationship=heir.relationship_label,
            property_address=heir.property.property_address,
            property_city=heir.property.property_address_city,
            owner_name=heir.property.property_owner_name_attom
        )

        # Create communication log
        comm_log = Communication.objects.create(
            property=heir.property,
            heir=heir,
            communication_type='ai_voice',
            direction='outbound',
            from_number=provider.forwarding_number or '',
            to_number=target_phone,
            message=personalized_script,
            status='sending',
            outcome='pending',
            provider='dropcowboy',
            initiated_by=request.user if request.user.is_authenticated else None
        )

        # Send via Drop Cowboy
        api_response = provider.send_ai_voicemail(
            to_number=target_phone,
            tts_body=personalized_script,
            voice_id=voice_id,
            foreign_id=str(comm_log.id)
        )

        # Update Status
        if not api_response['success']:
            comm_log.status = 'failed'
            comm_log.outcome_notes = str(api_response.get('error'))
            results["failed_count"] += 1
            results["details"].append({"heir": heir.name, "error": api_response.get('error')})
        else:
            comm_log.status = 'sent'
            comm_log.provider_sid = api_response.get('provider_sid')
            results["success_count"] += 1
            
        comm_log.save()
        
        # Update Heir Contact Status
        heir.contact_status = 'attempted'
        heir.last_contacted_at = timezone.now()
        heir.save()

    return Response(results, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([AllowAny]) 
def dropcowboy_webhook(request: Request) -> Response:
    """
    Webhook endpoint to receive Drop Cowboy delivery status updates.
    Protected by token authentication via query parameter.
    """
    # 1. Validate the Token
    token = request.GET.get('token')
    expected_token = os.environ.get('SMS_WEBHOOK_TOKEN', 'Y52SZaSjHh6RA7X34Qfv')
    
    if not token or token != expected_token:
        return Response({'error': 'Invalid or missing token'}, status=status.HTTP_401_UNAUTHORIZED)

    # 2. Extract Drop Cowboy's Payload
    foreign_id = request.data.get('foreign_id') 
    delivery_status = request.data.get('status')
    # error_message = request.data.get('error_message', '')
    error_message = request.data.get('reason', '')

    if not foreign_id or not delivery_status:
        return Response({'error': 'Missing foreign_id or status'}, status=status.HTTP_400_BAD_REQUEST)

    # 3. Find the corresponding Communication record
    try:
        communication = Communication.objects.get(id=foreign_id, provider='dropcowboy')
    except (Communication.DoesNotExist, ValueError):
        return Response({'error': 'Communication record not found'}, status=status.HTTP_404_NOT_FOUND)

    # 4. Map Drop Cowboy's status to our internal CRM statuses
    status_lower = str(delivery_status).lower()
    
    if status_lower in ['delivered', 'success', 'completed']:
        communication.status = 'delivered'
        communication.outcome = 'successful'
    elif status_lower in ['failure', 'failed', 'undelivered', 'error', 'rejected']:
        communication.status = 'failed'
        communication.outcome = 'undelivered'
        if error_message:
            communication.outcome_notes = str(error_message)
    else:
        # For 'queued', 'processing', etc.
        communication.status = 'sending'

    communication.save()

    # 5. Push real-time WebSocket update so the React UI changes instantly
    try:
        from .websocket_helpers import send_communication_count_update
        send_communication_count_update()
    except Exception as e:
        print(f"WebSocket update failed: {e}")

    return Response({'success': True, 'message': 'Status updated'}, status=status.HTTP_200_OK)