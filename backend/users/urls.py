"""
URLs for users app.
"""
from django.urls import path
from . import views

app_name = 'users'

urlpatterns = [
    # Authentication endpoints
    path('auth/google/', views.google_auth, name='google_auth'),
    path('auth/check/', views.check_auth, name='check_auth'),
    path('auth/logout/', views.logout_view, name='logout'),
    
    # User management endpoints
    path('', views.list_users, name='list_users'),
    path('activity-log/', views.activity_log_list, name='activity_log_list'),
    path('for-assignment/', views.list_users_for_assignment, name='list_users_for_assignment'),
    path('create/', views.create_user, name='create_user'),
    path('<int:user_id>/role/', views.update_user_role, name='update_user_role'),
    path('<int:user_id>/update/', views.update_user, name='update_user'),
    path('<int:user_id>/', views.delete_user, name='delete_user'),
]

