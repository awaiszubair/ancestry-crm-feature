"""
Helper to record user activity for admin monitoring.
"""
import logging
from typing import Optional, Any, Dict
from django.contrib.auth.models import User
from rest_framework.request import Request

from users.models import ActivityLog, ACTION_LOGIN, ACTION_LOGOUT, ACTION_IDLE_LOGOUT, ACTION_ACTION

logger = logging.getLogger(__name__)


def _get_client_ip(request: Optional[Any]) -> Optional[str]:
    """Return the user's external/client IP, not the server or proxy IP."""
    if request is None or not getattr(request, 'META', None):
        return None
    meta = request.META
    # X-Forwarded-For: first IP is the client when behind proxy/load balancer
    xff = meta.get('HTTP_X_FORWARDED_FOR')
    if xff:
        return xff.split(',')[0].strip()
    # X-Real-IP (nginx, etc.)
    xri = meta.get('HTTP_X_REAL_IP')
    if xri:
        return xri.strip()
    # Cloudflare
    cf = meta.get('HTTP_CF_CONNECTING_IP')
    if cf:
        return cf.strip()
    # Fallback (may be proxy/server IP when behind reverse proxy)
    return meta.get('REMOTE_ADDR')


def _get_user_agent(request: Optional[Any]) -> str:
    if request is None:
        return ''
    return (request.META.get('HTTP_USER_AGENT') or '')[:500]


def log_activity(
    user: Optional[User],
    action_type: str,
    details: Optional[Dict[str, Any]] = None,
    request: Optional[Request] = None,
) -> Optional[ActivityLog]:
    """Record an activity log entry. Returns the created ActivityLog or None on error."""
    try:
        return ActivityLog.objects.create(
            user=user,
            action_type=action_type,
            details=details or {},
            ip_address=_get_client_ip(request),
            user_agent=_get_user_agent(request),
        )
    except Exception as e:
        logger.exception("ActivityLog create failed: %s", e)
        return None


def log_login(user: User, request: Optional[Request] = None) -> None:
    """Log a successful login."""
    log_activity(user, ACTION_LOGIN, request=request)


def log_logout(user: Optional[User], request: Optional[Request] = None, idle: bool = False) -> None:
    """Log a logout (manual or idle)."""
    action = ACTION_IDLE_LOGOUT if idle else ACTION_LOGOUT
    log_activity(user, action, details={'idle': idle}, request=request)


def log_action(user: User, method: str, path: str, request: Optional[Request] = None) -> None:
    """Log an authenticated user action (e.g. PUT /api/properties/1/update/)."""
    log_activity(
        user,
        ACTION_ACTION,
        details={'method': method, 'path': path},
        request=request,
    )
