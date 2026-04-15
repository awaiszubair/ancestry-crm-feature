"""
Views for third-party API endpoints.
"""
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.request import Request
from django.db.models import Q
from typing import List, Dict, Any
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiExample
from drf_spectacular.types import OpenApiTypes

from .authentication import APIKeyAuthentication
from .permissions import HasValidAPIKey
from .serializers import (
    HeirSearchSerializer,
    HeirRecordSerializer,
    FamilyTreeSerializer,
    CaseRecordSerializer,
)
from heirs.models import Heir
from properties.models import Property
from .models import FamilyTree, CaseRecord


@extend_schema(
    summary="Search for heir records",
    description="Search for discovered heir records by name and optional parent names.",
    request=HeirSearchSerializer,
    responses={
        200: HeirRecordSerializer(many=True),
        400: {"description": "Invalid request data"},
        401: {"description": "Authentication required"},
    },
    examples=[
        OpenApiExample(
            "Search by name",
            value={"name": "John Doe"},
            request_only=True,
        ),
        OpenApiExample(
            "Search by name and parents",
            value={
                "name": "Jane Smith",
                "parents": ["John Smith", "Mary Smith"]
            },
            request_only=True,
        ),
    ],
)
@api_view(['POST'])
@authentication_classes([APIKeyAuthentication])
@permission_classes([HasValidAPIKey])
def search_heirs(request: Request) -> Response:
    """
    POST /api/v1/external/search
    
    Accepts name and parents as input and returns discovered heir records.
    """
    serializer = HeirSearchSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    name = serializer.validated_data['name']
    parents = serializer.validated_data.get('parents', [])
    
    # Build query for heir search
    query = Q(name__icontains=name)
    
    # If parents are provided, search for heirs with matching parent relationships
    if parents:
        # Search for heirs where the property has related heirs matching parent names
        parent_query = Q()
        for parent_name in parents:
            parent_query |= Q(property__heirs__name__icontains=parent_name)
        query &= parent_query
    
    # Get matching heirs
    heirs = Heir.objects.filter(query).select_related('property').distinct()
    
    # Serialize results
    heir_serializer = HeirRecordSerializer(heirs, many=True)
    
    return Response({
        'count': len(heir_serializer.data),
        'results': heir_serializer.data
    }, status=status.HTTP_200_OK)


@extend_schema(
    summary="Get case records",
    description="Returns the CRM match records (sourced from Skip Trace or obituaries) associated with the specific case ID.",
    parameters=[
        OpenApiParameter(
            name='id',
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            description='Case/Property ID',
        ),
    ],
    responses={
        200: CaseRecordSerializer(many=True),
        404: {"description": "Case not found"},
        401: {"description": "Authentication required"},
    },
)
@api_view(['GET'])
@authentication_classes([APIKeyAuthentication])
@permission_classes([HasValidAPIKey])
def get_case_records(request: Request, id: int) -> Response:
    """
    GET /api/v1/external/cases/{id}/records
    
    Returns the CRM match records associated with the specific case ID.
    """
    try:
        property_obj = Property.objects.get(id=id)
    except Property.DoesNotExist:
        return Response(
            {'error': 'Case not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    # Get case records for this property
    records = CaseRecord.objects.filter(property=property_obj).order_by('-created_at')
    
    # Also check if there's obituary data in the property itself
    records_data = []
    for record in records:
        records_data.append({
            'id': record.id,  # type: ignore[attr-defined]
            'source': record.source,
            'record_data': record.record_data,
            'created_at': record.created_at,
            'updated_at': record.updated_at,
        })
    
    # Include obituary data from property if available
    if property_obj.obituary_link:
        records_data.append({
            'id': None,
            'source': 'obituary',
            'record_data': {
                'obituary_link': property_obj.obituary_link,
                'obituary_summary': property_obj.obituary_summary,
                'complete_obituary_1': property_obj.complete_obituary_1,
                'complete_obituary_2': property_obj.complete_obituary_2,
                'complete_obituary_3': property_obj.complete_obituary_3,
            },
            'created_at': property_obj.created_at,
            'updated_at': property_obj.updated_at,
        })
    
    return Response({
        'case_id': id,
        'count': len(records_data),
        'results': records_data
    }, status=status.HTTP_200_OK)


@extend_schema(
    summary="Save family tree",
    description="Save the current state of the family tree, including positions, labels (sibling, child, parent, etc.), and connections.",
    parameters=[
        OpenApiParameter(
            name='id',
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            description='Case/Property ID',
        ),
    ],
    request={
        'application/json': {
            'type': 'object',
            'properties': {
                'tree_data': {
                    'type': 'object',
                    'description': 'Family tree structure with positions, labels, and connections',
                }
            }
        }
    },
    responses={
        200: FamilyTreeSerializer,
        201: FamilyTreeSerializer,
        400: {"description": "Invalid request data"},
        404: {"description": "Case not found"},
        401: {"description": "Authentication required"},
    },
)
@api_view(['POST'])
@authentication_classes([APIKeyAuthentication])
@permission_classes([HasValidAPIKey])
def save_family_tree(request: Request, id: int) -> Response:
    """
    POST /api/v1/external/cases/{id}/tree
    
    Save the current state of the family tree.
    """
    try:
        property_obj = Property.objects.get(id=id)
    except Property.DoesNotExist:
        return Response(
            {'error': 'Case not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    tree_data = request.data.get('tree_data')
    if not tree_data:
        return Response(
            {'error': 'tree_data is required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Get or create family tree (only one draft per property)
    family_tree, created = FamilyTree.objects.get_or_create(
        property=property_obj,
        is_submitted=False,
        defaults={'tree_data': tree_data}
    )
    
    if not created:
        # Update existing tree
        family_tree.tree_data = tree_data
        family_tree.save()
    
    serializer = FamilyTreeSerializer(family_tree)
    
    return Response(
        serializer.data,
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
    )


@extend_schema(
    summary="Submit family tree",
    description="Handle the final submission of the completed family tree for internal audit.",
    parameters=[
        OpenApiParameter(
            name='id',
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            description='Case/Property ID',
        ),
    ],
    responses={
        200: FamilyTreeSerializer,
        400: {"description": "Invalid request data or tree not found"},
        404: {"description": "Case not found"},
        401: {"description": "Authentication required"},
    },
)
@api_view(['POST'])
@authentication_classes([APIKeyAuthentication])
@permission_classes([HasValidAPIKey])
def submit_family_tree(request: Request, id: int) -> Response:
    """
    POST /api/v1/external/cases/{id}/submit
    
    Handle the final submission of the completed family tree for internal audit.
    """
    try:
        property_obj = Property.objects.get(id=id)
    except Property.DoesNotExist:
        return Response(
            {'error': 'Case not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    # Get the draft family tree
    try:
        family_tree = FamilyTree.objects.get(
            property=property_obj,
            is_submitted=False
        )
    except FamilyTree.DoesNotExist:
        return Response(
            {'error': 'No draft family tree found. Please save a tree first.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Mark as submitted
    from django.utils import timezone
    family_tree.is_submitted = True
    family_tree.submitted_at = timezone.now()
    family_tree.save()
    
    serializer = FamilyTreeSerializer(family_tree)
    
    return Response({
        'message': 'Family tree submitted successfully',
        'tree': serializer.data
    }, status=status.HTTP_200_OK)
