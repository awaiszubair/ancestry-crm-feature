"""
URLs for platform_settings app.
"""
from django.urls import path
from . import views

app_name = 'platform_settings'

urlpatterns = [
    path('api-config/', views.api_config_view, name='api_config'),
    path('test-api/', views.test_api, name='test_api'),
]

