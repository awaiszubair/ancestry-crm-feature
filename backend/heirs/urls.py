from django.urls import path
from . import views

urlpatterns = [
    path('properties/<int:property_id>/heirs/', views.get_property_heirs, name='get_property_heirs'),
    path('properties/<int:property_id>/heirs/enrich/', views.enrich_property_heirs, name='enrich_property_heirs'),
    path('properties/<int:property_id>/heirs/create/', views.create_heir, name='create_heir'),
    path('<int:heir_id>/', views.update_heir, name='update_heir'),
    path('<int:heir_id>/contact-status/', views.update_heir_contact_status, name='update_heir_contact_status'),
    path('<int:heir_id>/communications/', views.get_heir_communications, name='get_heir_communications'),
    path('communications/<int:communication_id>/outcome/', views.update_communication_outcome, name='update_communication_outcome'),
]




