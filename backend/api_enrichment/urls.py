from django.urls import path
from . import views

urlpatterns = [
    # API enrichment endpoints
    path('properties/<int:property_id>/enrich/attom/', views.enrich_property_attom, name='enrich_property_attom'),
    path('properties/<int:property_id>/enrich/reapi/', views.enrich_property_reapi, name='enrich_property_reapi'),
    path('properties/<int:property_id>/enrich/doxpop/', views.enrich_property_doxpop, name='enrich_property_doxpop'),
    path('properties/<int:property_id>/enrich/enformion/', views.enrich_property_enformion, name='enrich_property_enformion'),
    # Preforeclosure fetch endpoint
    path('fetch-attom-preforeclosure/', views.fetch_attom_preforeclosure, name='fetch_attom_preforeclosure'),
]


