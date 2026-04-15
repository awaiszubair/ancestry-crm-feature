"""
URL configuration for ai_messages app.
"""
from django.urls import path
from . import views

app_name = 'ai_messages'

urlpatterns = [
    path('generate-message/', views.generate_ai_message, name='generate_ai_message'),
    path('config-status/', views.get_ai_config_status, name='get_ai_config_status'),
]




