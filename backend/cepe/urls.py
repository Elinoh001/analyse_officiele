from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'files', views.CEPEFileViewSet, basename='cepe-file')
router.register(r'eleves', views.CEPEEleveViewSet, basename='cepe-eleve')
router.register(r'statistiques', views.CEPEStatistiqueViewSet, basename='cepe-statistique')
router.register(r'bulletins', views.CEPEBulletinViewSet, basename='cepe-bulletin')

app_name = 'cepe'

urlpatterns = [
    path('', include(router.urls)),
    # Routes supplémentaires
    path('files/<int:pk>/dashboard/', views.CEPEFileViewSet.as_view({'get': 'dashboard'}), name='cepe-file-dashboard'),
    path('files/upload-stats/', views.CEPEFileViewSet.as_view({'get': 'upload_stats'}), name='cepe-upload-stats'),
    path('eleves/classement/', views.CEPEEleveViewSet.as_view({'get': 'classement'}), name='cepe-eleves-classement'),
    path('eleves/stats-by-ecole/', views.CEPEEleveViewSet.as_view({'get': 'stats_by_ecole'}), name='cepe-eleves-stats-ecole'),
    path('eleves/export/', views.CEPEEleveViewSet.as_view({'get': 'export'}), name='cepe-eleves-export'),
    path('eleves/export-csv/', views.CEPEEleveViewSet.as_view({'get': 'export_csv'}), name='cepe-eleves-export-csv'),
    path('statistiques/classement-ecoles/', views.CEPEStatistiqueViewSet.as_view({'get': 'classement_ecoles'}), name='cepe-statistiques-classement-ecoles'),
    path('statistiques/global-stats/', views.CEPEStatistiqueViewSet.as_view({'get': 'global_stats'}), name='cepe-statistiques-global'),
    path('statistiques/matieres-stats/', views.CEPEStatistiqueViewSet.as_view({'get': 'matieres_stats'}), name='cepe-statistiques-matieres'),
    path('statistiques/by-cisco/', views.CEPEStatistiqueViewSet.as_view({'get': 'by_cisco'}), name='cepe-statistiques-by-cisco'),
    path('statistiques/by-dren/', views.CEPEStatistiqueViewSet.as_view({'get': 'by_dren'}), name='cepe-statistiques-by-dren'),
    path('statistiques/export/', views.CEPEStatistiqueViewSet.as_view({'get': 'export'}), name='cepe-statistiques-export'),
]