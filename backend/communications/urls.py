"""
URLs for communications app.
"""
from django.urls import path
from . import views

app_name = 'communications'

urlpatterns = [
    path('send-sms/', views.send_sms, name='send_sms'),
    path('make-call/', views.make_call, name='make_call'),
    path('bulk-ai-voicemail/', views.send_bulk_ai_voicemails, name='send_bulk_ai_voicemails'),
    path('webhook/dropcowboy/', views.dropcowboy_webhook, name='dropcowboy_webhook'),
    path('', views.get_communications, name='get_communications'),
    path('unread-count/', views.get_unread_sms_count, name='get_unread_sms_count'),
    path('<int:communication_id>/outcome/', views.update_communication_outcome, name='update_communication_outcome'),
    path('twilio/status/', views.get_twilio_config_status, name='get_twilio_config_status'),
    path('webhook/inbound-sms/', views.inbound_sms_webhook, name='inbound_sms_webhook'),
]

