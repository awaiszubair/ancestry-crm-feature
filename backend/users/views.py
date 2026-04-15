"""
Views for users app.
"""
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import IsAuthenticated, AllowAny, BasePermission
from rest_framework.response import Response
from rest_framework.request import Request
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from django.contrib.auth.models import User
from django.contrib.auth import login
from django.contrib.auth.models import AnonymousUser
from django.http import HttpRequest
from django.db.models import Q
from django.utils import timezone
from django.core.paginator import Paginator
from datetime import datetime
from typing import Optional
import requests
import logging
from django.conf import settings
from django.views.decorators.csrf import ensure_csrf_cookie
from .models import UserProfile, ActivityLog
from .serializers import UserProfileSerializer
from .permissions import IsAdminUser
from .helper.activity_log_helper import log_login, log_logout

logger = logging.getLogger(__name__)

# Get constants from settings
ADMIN_EMAIL = settings.ADMIN_EMAIL
GOOGLE_CLIENT_ID = settings.GOOGLE_CLIENT_ID


def _get_user_from_request(request: Request) -> Optional[User]:
    """Safely extract User from request, returning None if not authenticated or not a User instance"""
    if not request.user.is_authenticated:
        return None
    if isinstance(request.user, User):
        return request.user
    return None


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """
    SessionAuthentication that doesn't enforce CSRF.
    Used for login/logout endpoints where CSRF token isn't available yet.
    """
    def enforce_csrf(self, request: HttpRequest) -> None:
        return  # Skip CSRF check


class NoAuthentication(SessionAuthentication):
    """
    Authentication class that always returns an anonymous user.
    Used for endpoints that don't require authentication but need a user object.
    """
    def authenticate(self, request: HttpRequest) -> Optional[tuple[None, None]]:
        # Return None to indicate no authentication, which will set request.user to AnonymousUser
        return None


@api_view(['POST'])
@ensure_csrf_cookie
@authentication_classes([CsrfExemptSessionAuthentication])
@permission_classes([AllowAny])
def google_auth(request: Request) -> Response:
    """Handle Google OAuth token verification and login. Sets CSRF cookie for subsequent POSTs."""
    token = request.data.get('token')
    
    if not token:
        return Response({'error': 'Token is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Verify ID token with Google
    try:
        # Verify the ID token
        verify_url = 'https://oauth2.googleapis.com/tokeninfo'
        response = requests.get(verify_url, params={'id_token': token})
        
        if response.status_code != 200:
            return Response({'error': 'Invalid token'}, status=status.HTTP_401_UNAUTHORIZED)
        
        token_info = response.json()
        
        # Check if token is for the correct client
        if token_info.get('aud') != GOOGLE_CLIENT_ID:
            return Response({'error': 'Invalid client ID'}, status=status.HTTP_401_UNAUTHORIZED)
        
        email = token_info.get('email')
        
        if not email:
            return Response({'error': 'Email not found in token'}, status=status.HTTP_401_UNAUTHORIZED)
        
        # Check if user exists in the system (must be pre-added by admin)
        # Only the primary admin email can auto-create their account
        user = User.objects.filter(Q(username=email) | Q(email=email)).first()
        
        if not user:
            # Only allow primary admin to auto-register
            if email == ADMIN_EMAIL:
                user = User.objects.create(
                    username=email,
                    email=email,
                    first_name=token_info.get('given_name', ''),
                    last_name=token_info.get('family_name', ''),
                )
                try:
                    UserProfile.objects.create(user=user, role='admin')
                except Exception as profile_error:
                    # If UserProfile table doesn't exist, provide helpful error
                    error_str = str(profile_error)
                    if 'no such table' in error_str.lower() or 'does not exist' in error_str.lower() or 'relation' in error_str.lower():
                        return Response({
                            'error': 'Database migration required. Please run: python manage.py migrate',
                            'details': 'The UserProfile table does not exist. Migrations need to be applied.'
                        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                    # Re-raise other exceptions
                    raise
            else:
                # User not in system - reject login
                return Response({
                    'error': 'Access denied. Your account has not been added to the system. Please contact an administrator to request access.'
                }, status=status.HTTP_403_FORBIDDEN)
        
        # Update user info
        user.email = email
        user.first_name = token_info.get('given_name', '')
        user.last_name = token_info.get('family_name', '')
        user.save()
        
        # Get or create user profile
        try:
            profile, profile_created = UserProfile.objects.get_or_create(
                user=user,
                defaults={'role': 'admin' if email == ADMIN_EMAIL else 'member'}
            )
            
            # Update role if user is primary admin (in case they were previously a member)
            if email == ADMIN_EMAIL and profile.role != 'admin':
                profile.role = 'admin'
                profile.save()
        except Exception as profile_error:
            # If UserProfile table doesn't exist, provide helpful error
            error_str = str(profile_error)
            error_type = type(profile_error).__name__
            if 'no such table' in error_str.lower() or 'does not exist' in error_str.lower() or 'relation' in error_str.lower():
                return Response({
                    'error': 'Database migration required. Please run: python manage.py migrate',
                    'details': 'The UserProfile table does not exist. Migrations need to be applied.'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            # Return detailed error for debugging
            import traceback
            return Response({
                'error': f'Error creating/accessing user profile: {error_str}',
                'error_type': error_type,
                'details': traceback.format_exc()
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        # Login user
        login(request, user)
        log_login(user, request)

        return Response({
            'success': True,
            'user': {
                'id': user.id,  # type: ignore[attr-defined]  # type: ignore[attr-defined]
                'email': user.email,
                'name': user.get_full_name() or user.email,
                'role': profile.role
            }
        })
        
    except Exception as e:
        error_str = str(e)
        error_type = type(e).__name__
        import traceback
        traceback_str = traceback.format_exc()
        
        # Log the error for debugging
        logger.error(f"Google auth error: {error_str}", exc_info=True)
        
        # Check if it's a database table missing error
        if 'no such table' in error_str.lower() or 'does not exist' in error_str.lower() or 'relation' in error_str.lower():
            return Response({
                'error': 'Database migration required. Please run: python manage.py migrate',
                'details': error_str
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        # Return detailed error for debugging
        return Response({
            'error': error_str,
            'error_type': error_type,
            'details': traceback_str[:1000]  # Limit traceback length
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@ensure_csrf_cookie
@authentication_classes([SessionAuthentication])  # Use session authentication to check if user is logged in
@permission_classes([AllowAny])
def check_auth(request: Request) -> Response:
    """Check if user is authenticated. Also ensures CSRF cookie is set for subsequent POSTs."""
    try:
        # Safely check if user is authenticated
        # request.user will always be set (either authenticated user or AnonymousUser)
        is_authenticated = request.user.is_authenticated if hasattr(request.user, 'is_authenticated') else False
        
        if is_authenticated:
            profile = getattr(request.user, 'profile', None)
            
            # Create profile if it doesn't exist (for users created before UserProfile was added)
            try:
                current_user_email: str = getattr(request.user, 'email', '') or ''
                if not profile:
                    role = 'admin' if current_user_email == ADMIN_EMAIL else 'member'
                    profile = UserProfile.objects.create(user=request.user, role=role)
                else:
                    # Ensure admin email always has admin role
                    if current_user_email == ADMIN_EMAIL and profile.role != 'admin':
                        profile.role = 'admin'
                        profile.save()
                
                role = profile.role
            except Exception as profile_error:
                # If UserProfile table doesn't exist, return error
                error_str = str(profile_error)
                logger.error(f"check_auth profile error: {error_str}", exc_info=True)
                return Response({
                    'authenticated': False,
                    'error': 'Database migration required. Please run: python manage.py migrate',
                    'details': error_str
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            user_id: Optional[int] = getattr(request.user, 'id', None)
            user_email: str = getattr(request.user, 'email', '') or ''
            get_full_name = getattr(request.user, 'get_full_name', lambda: '')
            user_name: str = get_full_name() or user_email
            return Response({
                'authenticated': True,
                'user': {
                    'id': user_id,
                    'email': user_email,
                    'name': user_name,
                    'role': role
                }
            })
        else:
            return Response({
                'authenticated': False,
                'user': None
            })
    except Exception as e:
        error_str = str(e)
        error_type = type(e).__name__
        import traceback
        traceback_str = traceback.format_exc()
        logger.error(f"check_auth error: {error_str}", exc_info=True)
        return Response({
            'authenticated': False,
            'error': error_str,
            'error_type': error_type,
            'details': traceback_str[:1000]
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@authentication_classes([CsrfExemptSessionAuthentication])
@permission_classes([AllowAny])
def logout_view(request: Request) -> Response:
    """Logout user. Optional body: { reason: 'idle' } for idle timeout logout."""
    from django.contrib.auth import logout
    from django.contrib.sessions.models import Session

    # Log activity before clearing session (so we have the user). Only "idle_logout" when reason is explicitly 'idle'.
    if request.user.is_authenticated and isinstance(request.user, User):
        data = request.data if request.data is not None else {}
        reason = data.get('reason') if hasattr(data, 'get') else None
        idle = reason == 'idle'
        log_logout(request.user, request, idle=idle)

    # Get session key before flushing
    session_key = None
    if hasattr(request, 'session') and request.session.session_key:
        session_key = request.session.session_key

    # Logout the user (this removes user from request but doesn't delete session)
    if request.user.is_authenticated:
        logout(request)
    
    # Explicitly delete the session from database if it exists
    if session_key:
        try:
            Session.objects.filter(session_key=session_key).delete()
        except Exception:
            pass
    
    # Flush the session (clears all session data)
    if hasattr(request, 'session'):
        request.session.flush()
    
    # Create response and delete cookies
    response = Response({'success': True})
    
    # Delete sessionid cookie - must match the cookie settings
    response.delete_cookie(
        'sessionid',
        path='/',
        domain=None,
        samesite='Lax'
    )
    
    # Delete csrftoken cookie
    response.delete_cookie(
        'csrftoken',
        path='/',
        domain=None,
        samesite='Lax'
    )
    
    return response


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_users_for_assignment(request: Request) -> Response:
    """List all users for assignment dropdown (all authenticated users can see this)"""
    users = User.objects.all().select_related('profile')
    users_data = []
    for user in users:
        profile = getattr(user, 'profile', None)
        users_data.append({
            'id': user.id,  # type: ignore[attr-defined]
            'email': user.email,
            'name': user.get_full_name() or user.email,
            'role': profile.role if profile else 'member',
        })
    return Response({'users': users_data})


@api_view(['GET'])
@permission_classes([IsAdminUser])
def list_users(request: Request) -> Response:
    """List all users (admin only)"""
    users = User.objects.all().select_related('profile')
    users_data = []
    for user in users:
        profile = getattr(user, 'profile', None)
        users_data.append({
            'id': user.id,  # type: ignore[attr-defined]
            'email': user.email,
            'name': user.get_full_name() or user.email,
            'role': profile.role if profile else 'member',
            'created_at': user.date_joined.isoformat() if user.date_joined else None,
        })
    return Response({'users': users_data})


@api_view(['GET'])
@permission_classes([IsAdminUser])
def activity_log_list(request: Request) -> Response:
    """List all activity logs for admin monitoring (includes current user and all members).
    Query params: user_id, action_type, date_from, date_to, page, page_size."""
    queryset = ActivityLog.objects.all().select_related('user').order_by('-timestamp')
    user_id = request.query_params.get('user_id')
    if user_id:
        try:
            queryset = queryset.filter(user_id=int(user_id))
        except ValueError:
            pass
    action_type = request.query_params.get('action_type')
    if action_type:
        queryset = queryset.filter(action_type=action_type)
    date_from = request.query_params.get('date_from')
    if date_from:
        try:
            dt = datetime.fromisoformat(date_from.replace('Z', '+00:00'))
            if timezone.is_naive(dt):
                dt = timezone.make_aware(dt)
            queryset = queryset.filter(timestamp__gte=dt)
        except (ValueError, TypeError):
            pass
    date_to = request.query_params.get('date_to')
    if date_to:
        try:
            dt = datetime.fromisoformat(date_to.replace('Z', '+00:00'))
            if timezone.is_naive(dt):
                dt = timezone.make_aware(dt)
            queryset = queryset.filter(timestamp__lte=dt)
        except (ValueError, TypeError):
            pass
    page_size = min(int(request.query_params.get('page_size', 50)), 200)
    paginator = Paginator(queryset, page_size)
    page_num = int(request.query_params.get('page', 1))
    page = paginator.get_page(page_num)
    results = [
        {
            'id': log.id,
            'user_id': log.user_id,
            'user_email': log.user.email if log.user else None,
            'user_name': (log.user.get_full_name() or log.user.email) if log.user else None,
            'action_type': log.action_type,
            'timestamp': log.timestamp.isoformat() if log.timestamp else None,
            'details': log.details,
            'ip_address': log.ip_address,
            'user_agent': log.user_agent,
        }
        for log in page
    ]
    return Response({
        'results': results,
        'count': paginator.count,
        'total_pages': paginator.num_pages,
        'page': page_num,
    })


@api_view(['POST'])
@permission_classes([IsAdminUser])
def create_user(request: Request) -> Response:
    """Create a new user (admin only)"""
    # Double-check admin permission with better error message
    if not request.user.is_authenticated:
        return Response({
            'error': 'Authentication required'
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        profile = getattr(request.user, 'profile', None)
        if profile is None:
            return Response({'error': 'User profile not found'}, status=status.HTTP_404_NOT_FOUND)
        if profile.role != 'admin':
            return Response({
                'error': 'Admin privileges required. Your role: ' + profile.role
            }, status=status.HTTP_403_FORBIDDEN)
    except UserProfile.DoesNotExist:
        return Response({
            'error': 'User profile not found. Please log out and log back in.'
        }, status=status.HTTP_403_FORBIDDEN)
    
    email = request.data.get('email', '').strip().lower()
    role = request.data.get('role', 'member')
    
    if not email:
        return Response({
            'error': 'Email is required'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    if role not in ['admin', 'member']:
        return Response({
            'error': 'Invalid role. Must be "admin" or "member"'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if user already exists
    if User.objects.filter(email=email).exists():
        return Response({
            'error': 'User with this email already exists'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Create user
    user = User.objects.create_user(
        username=email,
        email=email,
    )
    
    # Create profile with role
    profile = UserProfile.objects.create(user=user, role=role)
    
    return Response({
        'success': True,
        'user': {
            'id': user.id,  # type: ignore[attr-defined]
            'email': user.email,
            'name': user.get_full_name() or user.email,
            'role': profile.role,
            'created_at': user.date_joined.isoformat() if user.date_joined else None,
        }
    }, status=status.HTTP_201_CREATED)


@api_view(['PUT'])
@permission_classes([IsAdminUser])
def update_user_role(request: Request, user_id: int) -> Response:
    """Update user role (admin only)"""
    try:
        user = User.objects.get(id=user_id)
        new_role = request.data.get('role')
        
        if new_role not in ['admin', 'member']:
            return Response({
                'error': 'Invalid role. Must be "admin" or "member"'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Prevent changing the admin email's role
        if user.email == ADMIN_EMAIL and new_role != 'admin':
            return Response({
                'error': f'Cannot change role for {ADMIN_EMAIL}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        profile, created = UserProfile.objects.get_or_create(user=user)
        profile.role = new_role
        profile.save()
        
        return Response({
            'success': True,
            'user': {
                'id': user.id,  # type: ignore[attr-defined]  # type: ignore[attr-defined]
                'email': user.email,
                'role': profile.role
            }
        })
    except User.DoesNotExist:
        return Response({
            'error': 'User not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['PUT'])
@permission_classes([IsAdminUser])
def update_user(request: Request, user_id: int) -> Response:
    """Update user name, email, and role (admin only)"""
    try:
        user = User.objects.get(id=user_id)
        email = request.data.get('email', '').strip().lower()
        name = request.data.get('name', '').strip()
        role = request.data.get('role')
        
        # Prevent changing the admin email
        if user.email == ADMIN_EMAIL and email and email != ADMIN_EMAIL:
            return Response({
                'error': f'Cannot change email for {ADMIN_EMAIL}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Validate and update email
        if email:
            if User.objects.filter(email=email).exclude(id=user_id).exists():
                return Response({
                    'error': 'User with this email already exists'
                }, status=status.HTTP_400_BAD_REQUEST)
            user.email = email
            user.username = email  # Keep username in sync with email
        
        # Update name (split into first_name and last_name)
        if name:
            name_parts = name.split(' ', 1)
            user.first_name = name_parts[0]
            user.last_name = name_parts[1] if len(name_parts) > 1 else ''
        
        user.save()
        
        # Update role if provided
        profile, _ = UserProfile.objects.get_or_create(user=user)
        if role:
            if role not in ['admin', 'member']:
                return Response({
                    'error': 'Invalid role. Must be "admin" or "member"'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Prevent changing the admin email's role
            if user.email == ADMIN_EMAIL and role != 'admin':
                return Response({
                    'error': f'Cannot change role for {ADMIN_EMAIL}'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            profile.role = role
            profile.save()
        
        return Response({
            'success': True,
            'user': {
                'id': user.id,  # type: ignore[attr-defined]
                'email': user.email,
                'name': user.get_full_name() or user.email,
                'role': profile.role
            }
        })
    except User.DoesNotExist:
        return Response({
            'error': 'User not found'
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def delete_user(request: Request, user_id: int) -> Response:
    """Delete a user (admin only)"""
    try:
        user = User.objects.get(id=user_id)
        
        # Prevent deleting the admin email
        if user.email == ADMIN_EMAIL:
            return Response({
                'error': f'Cannot delete {ADMIN_EMAIL}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Prevent deleting yourself
        target_user_id: Optional[int] = getattr(user, 'id', None)
        request_user_id: Optional[int] = getattr(request.user, 'id', None)
        if target_user_id is not None and request_user_id is not None and target_user_id == request_user_id:
            return Response({
                'error': 'Cannot delete your own account'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        user_email = user.email
        user.delete()
        
        return Response({
            'success': True,
            'message': f'User {user_email} has been deleted'
        })
    except User.DoesNotExist:
        return Response({
            'error': 'User not found'
        }, status=status.HTTP_404_NOT_FOUND)


