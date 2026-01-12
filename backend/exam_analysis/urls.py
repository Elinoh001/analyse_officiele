"""
URL configuration for exam_analysis project.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse

# Vue d'accueil de l'API
def api_home(request):
    return JsonResponse({
        'message': 'Exam Analysis API',
        'version': '1.0.0',
        'endpoints': {
            'cepe': '/api/cepe/',
            'bepc': '/api/bepc/',
            'admin': '/admin/',
        }
    })

urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),
    
    # Page d'accueil API
    path('', api_home, name='home'),
    
    # API endpoints
    path('api/', api_home, name='api_home'),
    path('api/cepe/', include('cepe.urls')),
    path('api/bepc/', include('bepc.urls')),
    
    # Autres apps si nécessaire
    # path('api/core/', include('core.urls')),
    # path('api/dashboard/', include('dashboard.urls')),
]

# Static files (CSS, JavaScript, Images)
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# IMPORTANT: NE PAS DÉFINIR LES HANDLERS ICI
# Supprimez ou commentez ces lignes si elles existent :
# handler400 = ...
# handler403 = ...
# handler404 = ...
# handler500 = ...