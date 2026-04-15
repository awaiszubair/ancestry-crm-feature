"""
URLs for notifications app.
"""
from django.urls import path
from . import views

app_name = 'notifications'

urlpatterns = [
    path('', views.list_notifications, name='list_notifications'),
    path('count/', views.get_notification_count, name='get_notification_count'),
    path('read-all/', views.mark_all_notifications_read, name='mark_all_notifications_read'),
    path('settings/', views.get_notification_settings, name='get_notification_settings'),
    path('settings/update/', views.update_notification_settings, name='update_notification_settings'),
    path('<int:notification_id>/read/', views.mark_notification_read, name='mark_notification_read'),
    path('<int:notification_id>/', views.delete_notification, name='delete_notification'),
]




