"""
WebSocket URL routing for the application.
"""
from django.urls import re_path
from notifications.consumers import NotificationCountConsumer
from communications.consumers import CommunicationCountConsumer
from property_details.consumers import PropertyNotesConsumer

websocket_urlpatterns = [
    re_path(r"ws/notifications/count/$", NotificationCountConsumer.as_asgi()),
    re_path(r"ws/communications/count/$", CommunicationCountConsumer.as_asgi()),
    re_path(r"ws/properties/(?P<property_id>\d+)/notes/$", PropertyNotesConsumer.as_asgi()),
]
