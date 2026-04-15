from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from typing import Optional, List, Dict, Any
from decimal import Decimal

from properties.models import Property
from .models import Heir, HeirPhoneNumber, HeirEmail
from .serializers import HeirSerializer, HeirPhoneNumberSerializer, HeirEmailSerializer
from .services.heir_service import calculate_heir_percentages
from communications.models import Communication
from communications.serializers import CommunicationSerializer
from api_enrichment.helper.enrichment_helper import log_api_call
from django.contrib.auth.models import User
from notifications.services.notification_service import create_notification


def _get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_property_heirs(request: Request, property_id: int) -> Response:
    """Get all heirs for a property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        heirs = Heir.objects.filter(property=property_obj).prefetch_related('phone_numbers', 'emails')
        serializer = HeirSerializer(heirs, many=True)
        
        # Calculate total percentage and identify any issues
        total_percentage = sum(float(heir.percentage or 0) for heir in heirs)
        return Response({
            'results': serializer.data,
            'total_percentage': total_percentage,
            'percentage_valid': abs(total_percentage - 1.0) < 0.0001  # Allow small floating point errors
        })
    except Property.DoesNotExist:
        return Response({
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def enrich_property_heirs(request: Request, property_id: int) -> Response:
    """Manually trigger heirs enrichment for a specific property"""
    try:
        property_obj = Property.objects.get(id=property_id)
        
        # TODO: This is a placeholder for the scraper integration
        # When the scraper is ready, it will:
        # 1. Scrape obituary and court records
        # 2. Extract heir information
        # 3. Calculate percentages based on inheritance laws
        # 4. Handle deceased heirs and find next responsible person
        
        # For now, return a message indicating the feature is coming
        user = _get_user_from_request(request)
        log_api_call(property_obj, 'Heirs Scraper', True, 'Heirs enrichment triggered (scraper not yet implemented)', user)
        
        return Response({
            'success': True,
            'message': 'Heirs enrichment endpoint is ready. Scraper integration will be implemented soon.',
            'note': 'This endpoint will fetch heir information via scraper and calculate ownership percentages.'
        })
        
    except Property.DoesNotExist:
        return Response({
            'success': False,
            'error': 'Property not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_heir_communications(request: Request, heir_id: int) -> Response:
    """Get communications for a specific heir with pagination and search"""
    try:
        heir = Heir.objects.get(id=heir_id)
    except Heir.DoesNotExist:
        return Response({'error': 'Heir not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Get pagination parameters
    limit = int(request.query_params.get('limit', 30))
    offset = int(request.query_params.get('offset', 0))
    search_query = request.query_params.get('search', '').strip()
    
    # Base queryset
    communications = Communication.objects.filter(heir=heir)
    
    # Apply search filter if provided
    if search_query:
        communications = communications.filter(message__icontains=search_query)
    
    # Get total count before pagination
    total_count = communications.count()
    
    # Order and paginate
    communications = communications.order_by('-created_at')[offset:offset + limit]
    
    serializer = CommunicationSerializer(communications, many=True)
    
    return Response({
        'heir_id': heir_id,
        'heir_name': heir.name,
        'results': serializer.data,
        'count': len(serializer.data),
        'total_count': total_count,
        'has_more': (offset + limit) < total_count,
        'next_offset': offset + limit if (offset + limit) < total_count else None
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
            property_obj = heir.property
            assigned_users = property_obj.assigned_to.all()
            current_user = _get_user_from_request(request)
            status_display = heir.get_contact_status_display()  # type: ignore[attr-defined]
            
            # Get property owner name for notification message
            property_owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or property_obj.property_address or 'Unknown Property'
            
            # Send notification to all assigned users (excluding the one who made the change)
            for assigned_user in assigned_users:
                if current_user and assigned_user.id != current_user.id:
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


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_heir_contact_status(request: Request, heir_id: int) -> Response:
    """Manually update heir contact status"""
    try:
        heir = Heir.objects.get(id=heir_id)
    except Heir.DoesNotExist:
        return Response({'error': 'Heir not found'}, status=status.HTTP_404_NOT_FOUND)
    
    contact_status = request.data.get('contact_status')
    
    valid_statuses = [choice[0] for choice in Heir.CONTACT_STATUS_CHOICES]
    if contact_status not in valid_statuses:
        return Response({'error': f'Invalid status. Must be one of: {valid_statuses}'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Track old status to detect changes
    old_status = heir.contact_status
    status_changed = old_status != contact_status
    
    heir.contact_status = contact_status
    heir.save()
    
    # Send notifications if status changed
    if status_changed:
        property_obj = heir.property
        assigned_users = property_obj.assigned_to.all()
        current_user = _get_user_from_request(request)
        status_display = heir.get_contact_status_display()  # type: ignore[attr-defined]
        
        # Get property owner name for notification message
        property_owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or property_obj.property_address or 'Unknown Property'
        
        # Send notification to all assigned users (excluding the one who made the change)
        for assigned_user in assigned_users:
            if current_user and assigned_user.id != current_user.id:
                create_notification(
                    user=assigned_user,
                    notification_type='heir_status_changed',
                    title='Heir Status Changed',
                    message=f'Heir "{heir.name}" status changed to "{status_display}" for property: {property_owner_name}',
                    property_obj=property_obj,
                    created_by=current_user
                )
    
    serializer = HeirSerializer(heir)
    return Response({
        'success': True,
        'heir': serializer.data
    })


def _update_heir_phone_numbers(heir: Heir, phone_numbers_data: List[Dict[str, Any]]) -> None:
    """Update phone numbers for an heir"""
    if len(phone_numbers_data) > 10:
        raise ValueError('Maximum 10 phone numbers allowed per heir')
    
    # Get existing phone number IDs
    existing_ids = {pn.id for pn in heir.phone_numbers.all()}  # type: ignore[attr-defined]
    provided_ids = {pn.get('id') for pn in phone_numbers_data if pn.get('id')}
    
    # Delete phone numbers that are no longer in the list
    ids_to_delete = existing_ids - provided_ids
    if ids_to_delete:
        HeirPhoneNumber.objects.filter(id__in=ids_to_delete).delete()
    
    # Create or update phone numbers
    for pn_data in phone_numbers_data:
        pn_id = pn_data.get('id')
        phone = pn_data.get('phone', '').strip()
        if not phone:
            continue
        
        if pn_id and pn_id in existing_ids:
            # Update existing
            try:
                pn = HeirPhoneNumber.objects.get(id=pn_id, heir=heir)
                pn.phone = phone
                pn.is_bad = pn_data.get('is_bad', False)
                pn.notes = pn_data.get('notes') or None
                pn.save()
            except HeirPhoneNumber.DoesNotExist:
                pass
        else:
            # Create new
            HeirPhoneNumber.objects.create(
                heir=heir,
                phone=phone,
                is_bad=pn_data.get('is_bad', False),
                notes=pn_data.get('notes') or None
            )


def _update_heir_emails(heir: Heir, emails_data: List[Dict[str, Any]]) -> None:
    """Update email addresses for an heir"""
    if len(emails_data) > 10:
        raise ValueError('Maximum 10 email addresses allowed per heir')
    
    # Get existing email IDs
    existing_ids = {email.id for email in heir.emails.all()}  # type: ignore[attr-defined]
    provided_ids = {email.get('id') for email in emails_data if email.get('id')}
    
    # Delete emails that are no longer in the list
    ids_to_delete = existing_ids - provided_ids
    if ids_to_delete:
        HeirEmail.objects.filter(id__in=ids_to_delete).delete()
    
    # Create or update emails
    for email_data in emails_data:
        email_id = email_data.get('id')
        email = email_data.get('email', '').strip().lower()
        if not email:
            continue
        
        if email_id and email_id in existing_ids:
            # Update existing
            try:
                em = HeirEmail.objects.get(id=email_id, heir=heir)
                em.email = email
                em.is_bad = email_data.get('is_bad', False)
                em.notes = email_data.get('notes') or None
                em.save()
            except HeirEmail.DoesNotExist:
                pass
        else:
            # Create new
            HeirEmail.objects.create(
                heir=heir,
                email=email,
                is_bad=email_data.get('is_bad', False),
                notes=email_data.get('notes') or None
            )


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def update_heir(request: Request, heir_id: int) -> Response:
    """Update or delete heir details"""
    try:
        heir = Heir.objects.get(id=heir_id)
    except Heir.DoesNotExist:
        return Response({'error': 'Heir not found'}, status=status.HTTP_404_NOT_FOUND)
    
    if request.method == 'DELETE':
        heir.delete()
        return Response({'success': True, 'message': 'Heir deleted successfully'})
    
    # Track old contact status to detect changes
    old_contact_status = heir.contact_status
    
    # Update heir fields
    updatable_fields = [
        'name', 'relationship', 'relationship_label', 'age', 'states',
        'address', 'phone', 'notes', 'percentage', 'is_deceased',
        'contact_status'
    ]
    
    for field in updatable_fields:
        if field in request.data:
            value = request.data[field]
            # Handle empty strings for nullable fields
            if value == '' and field in ['age', 'percentage']:
                value = None
            setattr(heir, field, value)
    
    # Handle next_responsible_person separately (it's a FK)
    if 'next_responsible_person' in request.data:
        nrp_id = request.data['next_responsible_person']
        if nrp_id:
            try:
                nrp = Heir.objects.get(id=nrp_id)
                heir.next_responsible_person = nrp
            except Heir.DoesNotExist:
                pass
        else:
            heir.next_responsible_person = None
    
    # Handle phone_numbers
    if 'phone_numbers' in request.data:
        try:
            phone_numbers_data = request.data['phone_numbers']
            if isinstance(phone_numbers_data, list):
                _update_heir_phone_numbers(heir, phone_numbers_data)
            else:
                return Response({'error': 'phone_numbers must be a list'}, status=status.HTTP_400_BAD_REQUEST)
        except ValueError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    
    # Handle emails
    if 'emails' in request.data:
        try:
            emails_data = request.data['emails']
            if isinstance(emails_data, list):
                _update_heir_emails(heir, emails_data)
            else:
                return Response({'error': 'emails must be a list'}, status=status.HTTP_400_BAD_REQUEST)
        except ValueError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if contact status changed
    status_changed = old_contact_status != heir.contact_status
    
    heir.save()
    
    # Send notifications if status changed
    if status_changed:
        property_obj = heir.property
        assigned_users = property_obj.assigned_to.all()
        current_user = _get_user_from_request(request)
        status_display = heir.get_contact_status_display()  # type: ignore[attr-defined]
        
        # Get property owner name for notification message
        property_owner_name = property_obj.property_owner_name_attom or property_obj.property_owner_name_re_api or property_obj.property_address or 'Unknown Property'
        
        # Send notification to all assigned users (excluding the one who made the change)
        for assigned_user in assigned_users:
            if current_user and assigned_user.id != current_user.id:
                create_notification(
                    user=assigned_user,
                    notification_type='heir_status_changed',
                    title='Heir Status Changed',
                    message=f'Heir "{heir.name}" status changed to "{status_display}" for property: {property_owner_name}',
                    property_obj=property_obj,
                    created_by=current_user
                )
    
    serializer = HeirSerializer(heir)
    return Response({
        'success': True,
        'heir': serializer.data
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_heir(request: Request, property_id: int) -> Response:
    """Create a new heir for a property"""
    try:
        property_obj = Property.objects.get(id=property_id)
    except Property.DoesNotExist:
        return Response({'error': 'Property not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Get and convert data with proper type conversions
    percentage = request.data.get('percentage')
    if percentage is not None:
        try:
            percentage = Decimal(str(percentage))
        except (ValueError, TypeError):
            percentage = None
    
    age = request.data.get('age')
    if age is not None and age != '':
        try:
            age = int(age)
        except (ValueError, TypeError):
            age = None
    else:
        age = None
    
    # Create heir with provided data
    heir_data = {
        'property': property_obj,
        'name': request.data.get('name', 'New Heir'),
        'relationship': request.data.get('relationship') or None,
        'relationship_label': request.data.get('relationship_label') or None,
        'age': age,
        'states': request.data.get('states') or None,
        'address': request.data.get('address') or None,
        'phone': request.data.get('phone') or None,
        'notes': request.data.get('notes') or None,
        'percentage': percentage,
        'is_deceased': request.data.get('is_deceased', False),
        'contact_status': request.data.get('contact_status', 'not_contacted'),
    }
    
    try:
        heir = Heir.objects.create(**heir_data)
        
        # Handle phone_numbers if provided
        if 'phone_numbers' in request.data:
            phone_numbers_data = request.data['phone_numbers']
            if isinstance(phone_numbers_data, list):
                try:
                    _update_heir_phone_numbers(heir, phone_numbers_data)
                except ValueError as e:
                    # Delete the heir if phone numbers validation fails
                    heir.delete()
                    return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
            else:
                heir.delete()
                return Response({'error': 'phone_numbers must be a list'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Handle emails if provided
        if 'emails' in request.data:
            emails_data = request.data['emails']
            if isinstance(emails_data, list):
                try:
                    _update_heir_emails(heir, emails_data)
                except ValueError as e:
                    # Delete the heir if emails validation fails
                    heir.delete()
                    return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
            else:
                heir.delete()
                return Response({'error': 'emails must be a list'}, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = HeirSerializer(heir)
        return Response({
            'success': True,
            'heir': serializer.data
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({
            'error': f'Error creating heir: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
