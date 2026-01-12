from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'files', views.BEPCFileViewSet, basename='bepc-file')
router.register(r'eleves', views.BEPCEleveViewSet, basename='bepc-eleve')
router.register(r'statistiques', views.BEPCStatistiqueViewSet, basename='bepc-statistique')
router.register(r'bulletins', views.BEPCBulletinViewSet, basename='bepc-bulletin')

app_name = 'bepc'

urlpatterns = [
    path('', include(router.urls)),
    
    # Routes spéciales
    path('files/<int:pk>/dashboard/', views.BEPCFileViewSet.as_view({'get': 'dashboard'}), name='bepc-file-dashboard'),
    path('eleves/classement/', views.BEPCEleveViewSet.as_view({'get': 'classement'}), name='bepc-eleves-classement'),
    path('eleves/export/', views.BEPCEleveViewSet.as_view({'get': 'export'}), name='bepc-eleves-export'),
    path('statistiques/par-serie/', views.BEPCStatistiqueViewSet.as_view({'get': 'par_serie'}), name='bepc-statistiques-par-serie'),
    path('statistiques/global-stats/', views.BEPCStatistiqueViewSet.as_view({'get': 'global_stats'}), name='bepc-statistiques-global'),
]