from rest_framework import viewsets, status, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, Count, Avg, Max, Min
from django.db import transaction
import pandas as pd
from django.http import HttpResponse
from io import BytesIO
import csv

from .models import BEPCFile, BEPCEleve, BEPCStatistique, BEPCBulletin
from .serializers import (
    BEPCFileSerializer, BEPCEleveSerializer,
    BEPCStatistiqueSerializer, BEPCBulletinSerializer
)

# Gestion de l'import de BEPCExcelProcessor
try:
    from .services.excel_processor import BEPCExcelProcessor
except ImportError:
    # Fallback si le processeur n'existe pas
    class BEPCExcelProcessor:
        def __init__(self, path):
            self.path = path
        
        def process(self):
            return {
                'success': False,
                'error': 'Processeur Excel non implémenté',
                'eleves_data': [],
                'statistiques_data': [],
                'data': {'summary': {}}
            }

class BEPCFileViewSet(viewsets.ModelViewSet):
    """API pour les fichiers BEPC"""
    queryset = BEPCFile.objects.all()
    serializer_class = BEPCFileSerializer
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['annee', 'serie', 'est_analyse']
    search_fields = ['nom_fichier']
    
    def get_queryset(self):
        return BEPCFile.objects.all().order_by('-date_upload')
    
    def perform_create(self, serializer):
        """Upload et analyse automatique"""
        file_instance = serializer.save()
        
        try:
            # Analyser automatiquement
            processor = BEPCExcelProcessor(file_instance.fichier.path)
            result = processor.process()
            
            if result['success']:
                with transaction.atomic():
                    # Enregistrer les élèves si des données sont disponibles
                    if result.get('eleves_data'):
                        eleves_to_create = []
                        for eleve_data in result['eleves_data']:
                            eleve = BEPCEleve(fichier=file_instance, **eleve_data)
                            eleves_to_create.append(eleve)
                        
                        BEPCEleve.objects.bulk_create(eleves_to_create)
                    
                    # Enregistrer les statistiques si des données sont disponibles
                    if result.get('statistiques_data'):
                        stats_to_create = []
                        for stat_data in result['statistiques_data']:
                            stat = BEPCStatistique(fichier=file_instance, **stat_data)
                            stats_to_create.append(stat)
                        
                        BEPCStatistique.objects.bulk_create(stats_to_create)
                    
                    # Mettre à jour le fichier avec le résumé
                    summary = result['data'].get('summary', {})
                    file_instance.total_eleves = summary.get('total_eleves', 0)
                    file_instance.total_admis = summary.get('total_admis', 0)
                    file_instance.taux_reussite = summary.get('taux_reussite', 0)
                    file_instance.moyenne_generale = summary.get('moyenne_generale', 0)
                    file_instance.serie = summary.get('serie_principale', 'A')
                    file_instance.est_analyse = True
                    file_instance.save()
            
            else:
                file_instance.erreur_analyse = result.get('error', 'Erreur inconnue')
                file_instance.save()
                
        except Exception as e:
            file_instance.erreur_analyse = str(e)
            file_instance.save()
    
    @action(detail=True, methods=['get'])
    def dashboard(self, request, pk=None):
        """Dashboard du fichier BEPC"""
        bepc_file = self.get_object()
        
        # Statistiques globales
        stats = BEPCStatistique.objects.filter(fichier=bepc_file)
        
        data = {
            'global': {
                'total_eleves': bepc_file.total_eleves,
                'total_admis': bepc_file.total_admis,
                'taux_reussite': bepc_file.taux_reussite,
                'moyenne_generale': bepc_file.moyenne_generale,
                'serie': bepc_file.get_serie_display(),
            },
            'par_serie': list(stats.values('serie').annotate(
                total=Count('id'),
                taux_reussite=Avg('taux_reussite'),
                moyenne=Avg('moyenne_generale')
            )),
            'top_lycees': stats.order_by('-taux_reussite')[:10].values(
                'code_etab', 'nom_etablissement', 'serie', 'taux_reussite', 'moyenne_generale'
            ),
            'matieres': self.get_matiere_stats(bepc_file)
        }
        
        return Response(data)
    
    def get_matiere_stats(self, bepc_file):
        """Statistiques par matière"""
        eleves = BEPCEleve.objects.filter(fichier=bepc_file)
        
        matieres = [
            ('malagasy', 'Malagasy'),
            ('francais', 'Français'),
            ('anglais', 'Anglais'),
            ('mathematiques', 'Mathématiques'),
            ('physique', 'Physique'),
            ('science', 'Science'),
            ('histoire_geo', 'Histoire-Géo'),
            ('eps', 'EPS'),
            ('bonus', 'Bonus')
        ]
        
        stats = []
        for field, nom in matieres:
            avg = eleves.aggregate(avg=Avg(field))['avg'] or 0
            max_val = eleves.aggregate(max=Max(field))['max'] or 0
            min_val = eleves.aggregate(min=Min(field))['min'] or 0
            
            stats.append({
                'matiere': nom,
                'moyenne': round(avg, 2),
                'maximum': round(max_val, 2),
                'minimum': round(min_val, 2)
            })
        
        return stats

class BEPCEleveViewSet(viewsets.ReadOnlyModelViewSet):
    """API pour les élèves BEPC"""
    serializer_class = BEPCEleveSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['code_etab', 'serie_detectee', 'decision', 'sexe']
    search_fields = ['nom', 'prenom', 'cdt_id', 'numero']
    
    def get_queryset(self):
        queryset = BEPCEleve.objects.all()
        
        # Filtrer par fichier si spécifié
        file_id = self.request.query_params.get('file')
        if file_id:
            queryset = queryset.filter(fichier_id=file_id)
            
        return queryset
    
    @action(detail=False, methods=['get'])
    def classement(self, request):
        """Classement des élèves par série"""
        queryset = self.filter_queryset(self.get_queryset())
        file_id = request.query_params.get('file')
        code_etab = request.query_params.get('code_etab')
        serie = request.query_params.get('serie')
        
        if file_id:
            queryset = queryset.filter(fichier_id=file_id)
        
        if code_etab:
            queryset = queryset.filter(code_etab=code_etab)
        
        if serie:
            queryset = queryset.filter(serie_detectee=serie)
        
        queryset = queryset.order_by('-moyenne_bepc')
        page = self.paginate_queryset(queryset)
        
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def export(self, request):
        """Exporter les élèves en Excel"""
        self.pagination_class = None
        queryset = self.filter_queryset(self.get_queryset())
        
        data = []
        for eleve in queryset:
            data.append({
                'Numero': eleve.numero,
                'CDT_ID': eleve.cdt_id,
                'Matricule': eleve.matricule,
                'Nom': eleve.nom,
                'Prénom': eleve.prenom,
                'Sexe': eleve.sexe,
                'Code_Ecole': eleve.code_ecole or '',
                'Code_Etab': eleve.code_etab,
                'Ecole_Origine': eleve.ecole_origine or '',
                'Lycée': eleve.lycee or '',
                'Code_CISCO': eleve.code_cisco or '',
                'Série': eleve.serie_detectee or '',
                'Malagasy': eleve.malagasy or 0,
                'Français': eleve.francais or 0,
                'Anglais': eleve.anglais or 0,
                'Mathématiques': eleve.mathematiques or 0,
                'Physique': eleve.physique or 0,
                'Science': eleve.science or 0,
                'Histoire_Géo': eleve.histoire_geo or 0,
                'EPS': eleve.eps or 0,
                'Bonus': eleve.bonus or 0,
                'Total_BEPC': eleve.total_bepc or 0,
                'Moyenne_BEPC': eleve.moyenne_bepc or 0,
                'Decision': eleve.decision,
                'Mention': eleve.mention or '',
                'Rang_Lycée': eleve.rang_lycee or 0,
                'Rang_Region': eleve.rang_region or 0,
            })
        
        if not data:
            return Response(
                {'detail': 'Aucun élève à exporter'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        df = pd.DataFrame(data)
        
        output = BytesIO()
        try:
            with pd.ExcelWriter(output, engine='openpyxl') as writer:
                df.to_excel(writer, sheet_name='Élèves BEPC', index=False)
            
            output.seek(0)
            
            response = HttpResponse(
                output.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
            response['Content-Disposition'] = 'attachment; filename="eleves_bepc_export.xlsx"'
            
            return response
            
        except Exception as e:
            return Response(
                {'error': f'Erreur lors de la génération du fichier: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class BEPCStatistiqueViewSet(viewsets.ReadOnlyModelViewSet):
    """API pour les statistiques BEPC"""
    serializer_class = BEPCStatistiqueSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['code_cisco', 'serie']
    search_fields = ['nom_etablissement', 'code_etab']
    
    def get_queryset(self):
        queryset = BEPCStatistique.objects.all()
        
        file_id = self.request.query_params.get('file')
        if file_id:
            queryset = queryset.filter(fichier_id=file_id)
            
        return queryset
    
    @action(detail=False, methods=['get'])
    def par_serie(self, request):
        """Statistiques agrégées par série"""
        queryset = self.filter_queryset(self.get_queryset())
        
        stats = queryset.values('serie').annotate(
            total_lycees=Count('code_etab', distinct=True),
            total_eleves=Sum('total_eleves'),
            total_admis=Sum('total_admis'),
            taux_reussite=Avg('taux_reussite'),
            moyenne_generale=Avg('moyenne_generale')
        ).order_by('serie')
        
        return Response(stats)
    
    @action(detail=False, methods=['get'])
    def global_stats(self, request):
        """Statistiques globales"""
        queryset = self.filter_queryset(self.get_queryset())
        
        aggregated = queryset.aggregate(
            total_eleves=Sum('total_eleves'),
            total_admis=Sum('total_admis'),
            total_ajournes=Sum('total_ajournes'),
            total_refuses=Sum('total_refuses'),
            moyenne_generale=Avg('moyenne_generale'),
            taux_reussite=Avg('taux_reussite')
        )
        
        # Top lycées
        top_lycees = queryset.values('code_etab', 'nom_etablissement', 'serie').annotate(
            taux_reussite=Avg('taux_reussite')
        ).order_by('-taux_reussite')[:5]
        
        data = {
            'global': {
                'total_eleves': aggregated['total_eleves'] or 0,
                'total_admis': aggregated['total_admis'] or 0,
                'total_ajournes': aggregated['total_ajournes'] or 0,
                'total_refuses': aggregated['total_refuses'] or 0,
                'moyenne_generale': round(aggregated['moyenne_generale'] or 0, 2),
                'taux_reussite': round(aggregated['taux_reussite'] or 0, 2),
            },
            'top_lycees': list(top_lycees)
        }
        
        return Response(data)

class BEPCBulletinViewSet(viewsets.ModelViewSet):
    """API pour les bulletins BEPC"""
    queryset = BEPCBulletin.objects.all()
    serializer_class = BEPCBulletinSerializer
    permission_classes = [AllowAny]
    
    def perform_create(self, serializer):
        # Logique pour générer les bulletins
        serializer.save()