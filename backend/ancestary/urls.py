"""
URL configuration for ancestary project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from properties.viewsets import PropertyViewSet
from properties.views import (
    autocomplete, get_states, 
    get_property_statistics, bulk_update_properties, bulk_delete_properties,
    list_filter_presets, create_filter_preset, delete_filter_preset
)
from properties.imports import upload_csv, download_sample_csv
from api_enrichment.views import fetch_attom_preforeclosure
from ancestary.views import root_view, trigger_sentry_error
from users.views import google_auth, check_auth, logout_view
from property_details.views import (
    get_property_detail, update_property_detail, delete_property_detail, archive_property_detail
)

router = DefaultRouter()
router.register(r'properties', PropertyViewSet, basename='property')

urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),
    
    # API routes - Auth endpoints are now in users app but kept here for backward compatibility
    path('api/auth/google/', google_auth, name='google_auth'),
    path('api/auth/check/', check_auth, name='check_auth'),
    path('api/auth/logout/', logout_view, name='logout'),
    path('api/autocomplete/', autocomplete, name='autocomplete'),
    path('api/states/', get_states, name='get_states'),
    path('api/properties/statistics/', get_property_statistics, name='get_property_statistics'),
    path('api/properties/bulk-update/', bulk_update_properties, name='bulk_update_properties'),
    path('api/properties/bulk-delete/', bulk_delete_properties, name='bulk_delete_properties'),
    path('api/properties/filter-presets/', list_filter_presets, name='list_filter_presets'),
    path('api/properties/filter-presets/create/', create_filter_preset, name='create_filter_preset'),
    path('api/properties/filter-presets/<int:preset_id>/delete/', delete_filter_preset, name='delete_filter_preset'),
    
    # Property detail operations (must come before router to override default routes)
    path('api/properties/<int:property_id>/', get_property_detail, name='property-detail'),
    path('api/properties/<int:property_id>/update/', update_property_detail, name='property-update'),
    path('api/properties/<int:property_id>/delete/', delete_property_detail, name='property-delete'),
    path('api/properties/<int:property_id>/archive/', archive_property_detail, name='property-archive'),
    
    path('api/', include(router.urls)),
    path('api/upload-csv/', upload_csv, name='upload_csv'),
    path('api/download-sample-csv/', download_sample_csv, name='download_sample_csv'),
    path('api/fetch-attom-preforeclosure/', fetch_attom_preforeclosure, name='fetch_attom_preforeclosure'),
    
    # Include app URLs
    path('api/users/', include('users.urls')),
    path('api/communications/', include('communications.urls')),
    path('api/notifications/', include('notifications.urls')),
    path('api/settings/', include('platform_settings.urls')),
    path('api/ai/', include('ai_messages.urls')),
    path('api/reports/', include('reports.urls')),
    path('api/property-details/', include('property_details.urls')),
    path('api/heirs/', include('heirs.urls')),
    path('api/enrichment/', include('api_enrichment.urls')),
    
    # Third-party API endpoints (requires API key authentication)
    # Using dedicated prefix to avoid conflicts with internal APIs
    path('api/v1/external/', include('third_party_api.urls')),
    
    # Swagger/OpenAPI documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    
    # Sentry test route (only available when SENTRY_DSN is set or in DEBUG mode)
    path('api/sentry-debug/', trigger_sentry_error, name='sentry_debug'),
    
    # Serve frontend static files (JS, CSS, etc.) via WhiteNoise
    # WhiteNoise will serve these from STATICFILES_DIRS (which includes frontend_dist)
    # Serve frontend index.html for all other routes (React Router)
    re_path(r'^(?!api|admin|static).*$', root_view, name='root'),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
