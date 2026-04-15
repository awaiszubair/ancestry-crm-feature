"""
URL configuration for third-party API.
"""
from django.urls import path
from . import views

app_name = 'third_party_api'

urlpatterns = [
    path('search', views.search_heirs, name='search_heirs'),
    path('cases/<int:id>/records', views.get_case_records, name='get_case_records'),
    path('cases/<int:id>/tree', views.save_family_tree, name='save_family_tree'),
    path('cases/<int:id>/submit', views.submit_family_tree, name='submit_family_tree'),
]


