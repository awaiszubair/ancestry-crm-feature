from django.urls import path
from . import views

urlpatterns = [
    # Property detail operations
    path('properties/<int:property_id>/', views.get_property_detail, name='get_property_detail'),
    path('properties/<int:property_id>/update/', views.update_property_detail, name='update_property_detail'),
    path('properties/<int:property_id>/delete/', views.delete_property_detail, name='delete_property_detail'),
    path('properties/<int:property_id>/archive/', views.archive_property_detail, name='archive_property_detail'),
    
    # Property change logs
    path('properties/<int:property_id>/change-logs/', views.get_property_change_logs, name='get_property_change_logs'),
    path('properties/<int:property_id>/last-api-run-status/', views.get_last_api_run_status, name='get_last_api_run_status'),
    path('properties/<int:property_id>/notes/', views.property_notes_list_create, name='property_notes_list_create'),
    path('properties/<int:property_id>/notes/<int:note_id>/', views.property_note_detail, name='property_note_detail'),
]
