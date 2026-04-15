"""
Middleware for user activity logging.
"""
from typing import Callable, Optional
from django.http import HttpRequest, HttpResponse
from django.contrib.auth.models import User

from users.helper.activity_log_helper import log_action

# Paths we already log in views (login, logout) - do not log again
SKIP_LOG_PATHS = {'/api/auth/google/', '/api/auth/logout/', '/api/auth/check/'}
STATE_CHANGING_METHODS = {'POST', 'PUT', 'PATCH', 'DELETE'}


class ActivityLogMiddleware:
    """Log authenticated user actions (POST/PUT/PATCH/DELETE) to API for admin monitoring."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        return self.get_response(request)

    def process_view(
        self,
        request: HttpRequest,
        view_func: Callable,
        view_args: tuple,
        view_kwargs: dict,
    ) -> Optional[HttpResponse]:
        if request.method not in STATE_CHANGING_METHODS:
            return None
        path = request.path
        if not path.startswith('/api/') or any(
            path == p or path.startswith(p.rstrip('/') + '/') for p in SKIP_LOG_PATHS
        ):
            return None
        if not request.user.is_authenticated or not isinstance(request.user, User):
            return None
        log_action(request.user, request.method, path, request)
        return None
