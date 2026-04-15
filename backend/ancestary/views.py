"""
Project-level views for the ancestary application.
"""
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.views.decorators.cache import never_cache
from django.conf import settings
import os
import json


@never_cache
def root_view(request: HttpRequest) -> HttpResponse:
    """Serve the frontend React app for all non-API routes"""
    frontend_index = os.path.join(settings.BASE_DIR, 'frontend_dist', 'index.html')
    frontend_dir = os.path.join(settings.BASE_DIR, 'frontend_dist')
    
    # Debug info (only in DEBUG mode to avoid exposing paths in production)
    debug_info = {}
    if settings.DEBUG:
        debug_info = {
            'base_dir': str(settings.BASE_DIR),
            'frontend_index_path': frontend_index,
            'frontend_dir_exists': os.path.exists(frontend_dir),
            'index_exists': os.path.exists(frontend_index),
        }
        if os.path.exists(frontend_dir):
            try:
                debug_info['frontend_dir_contents'] = os.listdir(frontend_dir)
            except (OSError, PermissionError):
                pass
    
    if os.path.exists(frontend_index):
        with open(frontend_index, 'r', encoding='utf-8') as f:
            content = f.read()
            # In DEBUG mode, inject debug info as a comment
            if settings.DEBUG and debug_info:
                content = content.replace('</head>', f'<!-- Debug: {json.dumps(debug_info)} --></head>')
            return HttpResponse(content, content_type='text/html')
    else:
        # Fallback if frontend not built - include debug info in DEBUG mode
        response_data = {
            'message': 'Ancestry CRM API',
            'version': '1.0',
            'endpoints': {
                'api': '/api/',
                'auth': '/api/auth/',
                'properties': '/api/properties/',
                'admin': '/admin/'
            }
        }
        if settings.DEBUG:
            response_data['debug'] = debug_info
            response_data['note'] = 'Frontend not found. Check Dockerfile build process.'
        return JsonResponse(response_data)


def trigger_sentry_error(request: HttpRequest) -> HttpResponse:
    """
    Test route to verify Sentry is working correctly.
    This intentionally triggers a ZeroDivisionError to test Sentry error tracking.
    Only available when SENTRY_DSN is configured or in DEBUG mode.
    """
    # Intentionally trigger an error to test Sentry
    division_by_zero = 1 / 0  # noqa: F841
    return JsonResponse({'message': 'This should never be reached'})


