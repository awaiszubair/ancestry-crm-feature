"""
URL configuration for reports app.
"""
from django.urls import path
from . import views

app_name = 'reports'

urlpatterns = [
    path('', views.get_reports, name='get_reports'),
    path('kpi-properties/', views.get_kpi_properties, name='get_kpi_properties'),
]




