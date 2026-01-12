# cepe/views.py
"""
Views for cepe app.
"""

from django.shortcuts import render
from rest_framework.permissions import AllowAny
from rest_framework import viewsets, status, permissions, filters
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, Count, Avg, Max, Min, Sum, FloatField
from django.db.models.functions import Cast
from django.db import transaction
import pandas as pd
from django.http import HttpResponse
from io import BytesIO
import csv
from datetime import datetime
import json
from django.core.paginator import Paginator, EmptyPage, PageNotAnInteger

from .models import CEPEFile, CEPEEleve, CEPEStatistique, CEPEBulletin
from .serializers import (
    CEPEFileSerializer, CEPEEleveSerializer,
    CEPEStatistiqueSerializer, CEPEBulletinSerializer
)


# ==================== CEPE FILE VIEWSET ====================

class CEPEFileViewSet(viewsets.ModelViewSet):
    """API pour les fichiers CEPE"""
    queryset = CEPEFile.objects.all()
    serializer_class = CEPEFileSerializer
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['annee', 'session', 'est_analyse']
    search_fields = ['nom_fichier']
    
    def get_queryset(self):
        return CEPEFile.objects.all().order_by('-date_upload')
    
    def perform_create(self, serializer):
        file_instance = serializer.save()
        
        try:
            from .services.excel_processor import CEPEExcelProcessor
            processor = CEPEExcelProcessor(file_instance.fichier.path)
            result = processor.process()
            
            if result['success']:
                with transaction.atomic():
                    # Enregistrer les élèves
                    if result.get('eleves_data'):
                        eleves_to_create = []
                        for eleve_data in result['eleves_data']:
                            # Convertir les noms de colonnes si nécessaire
                            eleve = CEPEEleve(fichier=file_instance, **eleve_data)
                            eleves_to_create.append(eleve)
                        
                        CEPEEleve.objects.bulk_create(eleves_to_create)
                        print(f"✅ {len(eleves_to_create)} élèves créés")
                    
                    # Enregistrer les statistiques
                    if result.get('statistiques_data'):
                        stats_to_create = []
                        for stat_data in result['statistiques_data']:
                            stat = CEPEStatistique(fichier=file_instance, **stat_data)
                            stats_to_create.append(stat)
                        
                        CEPEStatistique.objects.bulk_create(stats_to_create)
                        print(f"✅ {len(stats_to_create)} statistiques créées")
                    
                    # Mettre à jour le fichier
                    summary = result['data'].get('summary', {})
                    file_instance.total_eleves = summary.get('total_eleves', 0)
                    file_instance.total_admis = summary.get('total_admis', 0)
                    file_instance.total_ajournes = summary.get('total_ajournes', 0)
                    file_instance.total_absents = summary.get('total_absents', 0)
                    file_instance.taux_reussite = summary.get('taux_reussite', 0)
                    file_instance.moyenne_generale = summary.get('moyenne_generale', 0)
                    file_instance.est_analyse = True
                    file_instance.save()
                    
                    print(f"✅ Fichier {file_instance.nom_fichier} analysé avec succès")
            
            else:
                file_instance.erreur_analyse = result.get('error', 'Erreur inconnue')
                file_instance.save()
                print(f"❌ Erreur d'analyse : {file_instance.erreur_analyse}")
                
        except Exception as e:
            file_instance.erreur_analyse = str(e)
            file_instance.save()
            print(f"❌ Erreur lors du traitement : {str(e)}")
    
    @action(detail=True, methods=['get'])
    def eleves(self, request, pk=None):
        """Liste des élèves d'un fichier"""
        cepe_file = self.get_object()
        eleves = CEPEEleve.objects.filter(fichier=cepe_file)
        
        page = self.paginate_queryset(eleves)
        if page is not None:
            serializer = CEPEEleveSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        
        serializer = CEPEEleveSerializer(eleves, many=True, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def dashboard(self, request, pk=None):
        """Dashboard du fichier"""
        cepe_file = self.get_object()
        
        # Statistiques
        stats = CEPEStatistique.objects.filter(fichier=cepe_file)
        top_ecoles = stats.order_by('-taux_reussite')[:10].values(
            'code_etab', 'nom_etablissement', 'cisco', 'taux_reussite', 'moyenne_generale'
        )
        
        # Statistiques par CISCO
        stats_cisco = stats.values('cisco').annotate(
            total_ecoles=Count('code_etab', distinct=True),
            total_eleves=Sum('total_eleves'),
            total_admis=Sum('total_admis'),
            taux_reussite=Avg('taux_reussite')
        ).order_by('-taux_reussite')
        
        # Top élèves
        top_eleves = CEPEEleve.objects.filter(fichier=cepe_file).order_by('-moyenne')[:10].values(
            'numero', 'cdt_id', 'ecole_origine', 'moyenne', 'mention', 'rang_ecole'
        )
        
        # Distribution des décisions
        decisions_dist = CEPEEleve.objects.filter(fichier=cepe_file).values(
            'decision'
        ).annotate(
            count=Count('id')
        ).order_by('decision')
        
        data = {
            'global': {
                'total_eleves': cepe_file.total_eleves or 0,
                'total_admis': cepe_file.total_admis or 0,
                'total_ajournes': cepe_file.total_ajournes or 0,
                'total_absents': cepe_file.total_absents or 0,
                'taux_reussite': cepe_file.taux_reussite or 0,
                'moyenne_generale': cepe_file.moyenne_generale or 0,
            },
            'par_cisco': list(stats_cisco),
            'top_ecoles': list(top_ecoles),
            'top_eleves': list(top_eleves),
            'decisions': list(decisions_dist)
        }
        
        return Response(data)
    
    @action(detail=False, methods=['get'])
    def upload_stats(self, request):
        """Statistiques des uploads"""
        try:
            stats = CEPEFile.objects.aggregate(
                total_files=Count('id'),
                analysed_files=Count('id', filter=Q(est_analyse=True)),
                error_files=Count('id', filter=~Q(erreur_analyse='')),
                total_eleves=Sum('total_eleves'),
                total_admis=Sum('total_admis')
            )
            
            recent_files = CEPEFile.objects.order_by('-date_upload')[:5].values(
                'id', 'nom_fichier', 'date_upload', 'est_analyse', 
                'total_eleves', 'total_admis', 'taux_reussite'
            )
            
            # Statistiques par année
            stats_annee = CEPEFile.objects.values('annee').annotate(
                total_files=Count('id'),
                total_eleves=Sum('total_eleves'),
                total_admis=Sum('total_admis')
            ).order_by('-annee')
            
            data = {
                'statistiques': {
                    'total_files': stats['total_files'] or 0,
                    'analysed_files': stats['analysed_files'] or 0,
                    'error_files': stats['error_files'] or 0,
                    'total_eleves': stats['total_eleves'] or 0,
                    'total_admis': stats['total_admis'] or 0,
                },
                'recent_files': list(recent_files),
                'par_annee': list(stats_annee)
            }
            
            return Response(data)
            
        except Exception as e:
            return Response({'error': str(e)}, status=500)


# ==================== CEPE ELEVE VIEWSET ====================

class CEPEEleveViewSet(viewsets.ReadOnlyModelViewSet):
    """API pour les élèves CEPE"""
    serializer_class = CEPEEleveSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['code_etab', 'cisco', 'decision', 'sexe', 'ecole_origine']
    search_fields = ['numero', 'cdt_id', 'xmatri', 'pere', 'mere']
    
    def get_queryset(self):
        queryset = CEPEEleve.objects.all()
        
        file_id = self.request.query_params.get('file')
        if file_id:
            queryset = queryset.filter(fichier_id=file_id)
            
        return queryset
    
    @action(detail=False, methods=['get'])
    def classement(self, request):
        """Classement des élèves"""
        queryset = self.filter_queryset(self.get_queryset())
        queryset = queryset.order_by('-moyenne')
        
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def stats_by_ecole(self, request):
        """Statistiques par école"""
        queryset = self.filter_queryset(self.get_queryset())
        
        stats = queryset.values('code_etab', 'ecole_origine', 'cisco').annotate(
            total_eleves=Count('id'),
            total_admis=Count('id', filter=Q(decision='admis')),
            total_ajournes=Count('id', filter=Q(decision='ajourne')),
            total_refuses=Count('id', filter=Q(decision='refuse')),
            moyenne_generale=Avg('moyenne'),
            meilleure_moyenne=Max('moyenne'),
            pire_moyenne=Min('moyenne')
        ).order_by('-moyenne_generale')
        
        return Response(stats)
    
    @action(detail=False, methods=['get'])
    def stats_matieres(self, request):
        """Statistiques par matière"""
        queryset = self.filter_queryset(self.get_queryset())
        
        # Fonction pour nettoyer les valeurs avant calcul
        def clean_avg(field_name):
            # Filtrer les valeurs non numériques
            cleaned_values = []
            for eleve in queryset:
                value = getattr(eleve, field_name)
                if value is not None:
                    try:
                        cleaned_values.append(float(value))
                    except (ValueError, TypeError):
                        pass
            return sum(cleaned_values) / len(cleaned_values) if cleaned_values else 0
        
        matieres_stats = {
            'malagasy': {
                'moyenne': clean_avg('malagasy'),
                'max': queryset.exclude(malagasy__isnull=True).aggregate(max=Max('malagasy'))['max'] or 0,
                'min': queryset.exclude(malagasy__isnull=True).aggregate(min=Min('malagasy'))['min'] or 0
            },
            'francais': {
                'moyenne': clean_avg('francais'),
                'max': queryset.exclude(francais__isnull=True).aggregate(max=Max('francais'))['max'] or 0,
                'min': queryset.exclude(francais__isnull=True).aggregate(min=Min('francais'))['min'] or 0
            },
            'SVT': {
                'moyenne': clean_avg('SVT'),
                'max': queryset.exclude(SVT__isnull=True).aggregate(max=Max('SVT'))['max'] or 0,
                'min': queryset.exclude(SVT__isnull=True).aggregate(min=Min('SVT'))['min'] or 0
            },
            'TFM': {
                'moyenne': clean_avg('TFM'),
                'max': queryset.exclude(TFM__isnull=True).aggregate(max=Max('TFM'))['max'] or 0,
                'min': queryset.exclude(TFM__isnull=True).aggregate(min=Min('TFM'))['min'] or 0
            },
            'geographie': {
                'moyenne': clean_avg('geographie'),
                'max': queryset.exclude(geographie__isnull=True).aggregate(max=Max('geographie'))['max'] or 0,
                'min': queryset.exclude(geographie__isnull=True).aggregate(min=Min('geographie'))['min'] or 0
            }
        }
        
        return Response(matieres_stats)
    
    @action(detail=False, methods=['get'])
    def export(self, request):
        """Exporter les élèves en Excel"""
        self.pagination_class = None
        queryset = self.filter_queryset(self.get_queryset())
        
        if not queryset.exists():
            return Response(
                {'detail': 'Aucun élève à exporter'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        data = []
        for eleve in queryset:
            data.append({
                'Numero': eleve.numero,
                'CDT_ID': eleve.cdt_id,
                'XMATRI': eleve.xmatri,
                'Nom': eleve.nom,
                'Prénom': eleve.prenom or '',
                'Sexe': eleve.sexe,
                'Code_Etab': eleve.code_etab,
                'Ecole_Origine': eleve.ecole_origine or '',
                'CISCO': eleve.cisco or '',
                'Code_DREN': eleve.code_dren or '',
                'Centre_Examen': eleve.centre_examen or '',
                'Malagasy': eleve.malagasy or 0,
                'Malagasy_Ress': eleve.malagasyRess or 0,
                'Français': eleve.francais or 0,
                'Français_Ress': eleve.francaisRess or 0,
                'SVT': eleve.SVT or 0,
                'TFM': eleve.TFM or 0,
                'Géographie': eleve.geographie or 0,
                'Total': eleve.total or 0,
                'Moyenne': eleve.moyenne or 0,
                'Decision': eleve.decision,
                'Mention': eleve.mention or '',
                'Rang_Ecole': eleve.rang_ecole or 0,
                'Rang_CISCO': eleve.rang_cisco or 0,
                'CEG_Accueil': eleve.ceg_acceuil or '',
                'Option': eleve.option or '',
                'Operation': eleve.operation or '',
                'Operateur': eleve.operateur or '',
            })
        
        df = pd.DataFrame(data)
        
        output = BytesIO()
        try:
            with pd.ExcelWriter(output, engine='openpyxl') as writer:
                df.to_excel(writer, sheet_name='Élèves', index=False)
            
            output.seek(0)
            
            response = HttpResponse(
                output.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
            response['Content-Disposition'] = 'attachment; filename="eleves_cepe_export.xlsx"'
            
            return response
            
        except Exception as e:
            return Response(
                {'error': f'Erreur lors de la génération du fichier: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def export_csv(self, request):
        """Exporter les élèves en CSV"""
        self.pagination_class = None
        queryset = self.filter_queryset(self.get_queryset())
        
        if not queryset.exists():
            return Response(
                {'detail': 'Aucun élève à exporter'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = 'attachment; filename="eleves_cepe.csv"'
        
        writer = csv.writer(response)
        
        # En-tête basée sur le modèle réel
        writer.writerow([
            'Numero', 'CDT_ID', 'XMATRI', 'Sexe', 'Nom', 'Prénom',
            'Code_Etab', 'Ecole_Origine', 'CISCO', 'Code_DREN',
            'Centre_Examen', 'Code_Centre', 'Sous_Centre',
            'Malagasy', 'Français', 'SVT', 'TFM', 'Géographie',
            'Total', 'Moyenne', 'Decision', 'Mention',
            'Rang_Ecole', 'Rang_CISCO', 'CEG_Accueil'
        ])
        
        for eleve in queryset:
            writer.writerow([
                eleve.numero,
                eleve.cdt_id,
                eleve.xmatri,
                eleve.sexe,
                eleve.nom,
                eleve.prenom or '',
                eleve.code_etab,
                eleve.ecole_origine or '',
                eleve.cisco or '',
                eleve.code_dren or '',
                eleve.centre_examen or '',
                eleve.code_centre or '',
                eleve.sous_centre_ecrit or '',
                eleve.malagasy or 0,
                eleve.francais or 0,
                eleve.SVT or 0,
                eleve.TFM or 0,
                eleve.geographie or 0,
                eleve.total or 0,
                eleve.moyenne or 0,
                eleve.decision,
                eleve.mention or '',
                eleve.rang_ecole or 0,
                eleve.rang_cisco or 0,
                eleve.ceg_acceuil or ''
            ])
        
        return response


# ==================== CEPE STATISTIQUE VIEWSET ====================

class CEPEStatistiqueViewSet(viewsets.ReadOnlyModelViewSet):
    """API pour les statistiques CEPE"""
    serializer_class = CEPEStatistiqueSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['cisco', 'code_dren', 'code_etab']
    search_fields = ['nom_etablissement', 'code_etab']
    
    def get_queryset(self):
        queryset = CEPEStatistique.objects.all()
        
        file_id = self.request.query_params.get('file')
        if file_id:
            queryset = queryset.filter(fichier_id=file_id)
            
        return queryset
    
    @action(detail=False, methods=['get'])
    def classement_ecoles(self, request):
        """Classement des écoles"""
        queryset = self.filter_queryset(self.get_queryset())
        
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 10))
        
        classement = queryset.values(
            'code_etab', 'nom_etablissement', 'cisco', 'code_dren'
        ).annotate(
            taux_reussite=Avg('taux_reussite'),
            moyenne_generale=Avg('moyenne_generale'),
            total_eleves=Sum('total_eleves'),
            total_admis=Sum('total_admis')
        ).order_by('-taux_reussite')
        
        start = (page - 1) * page_size
        end = start + page_size
        results = list(classement)[start:end]
        
        data = {
            'count': len(classement),
            'page': page,
            'page_size': page_size,
            'total_pages': (len(classement) + page_size - 1) // page_size,
            'results': results
        }
        
        return Response(data)
    
    @action(detail=False, methods=['get'])
    def global_stats(self, request):
        """Statistiques globales"""
        try:
            queryset = self.filter_queryset(self.get_queryset())
            
            aggregated = queryset.aggregate(
                total_eleves=Sum('total_eleves'),
                total_admis=Sum('total_admis'),
                total_ajournes=Sum('total_ajournes'),
                total_refuses=Sum('total_refuses'),
                moyenne_generale=Avg('moyenne_generale'),
                taux_reussite=Avg('taux_reussite')
            )
            
            # Statistiques par CISCO
            stats_cisco = queryset.values('cisco').annotate(
                total_eleves=Sum('total_eleves'),
                total_admis=Sum('total_admis'),
                taux_reussite=Avg('taux_reussite')
            ).order_by('-taux_reussite')[:10]
            
            # Top écoles
            top_ecoles = queryset.values(
                'code_etab', 'nom_etablissement', 'cisco'
            ).annotate(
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
                'top_cisco': list(stats_cisco),
                'top_ecoles': list(top_ecoles)
            }
            
            return Response(data)
            
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=500
            )
    
    @action(detail=False, methods=['get'])
    def by_cisco(self, request):
        """Statistiques par CISCO"""
        queryset = self.filter_queryset(self.get_queryset())
        
        stats_cisco = queryset.values('cisco').annotate(
            total_ecoles=Count('code_etab', distinct=True),
            total_eleves=Sum('total_eleves'),
            total_admis=Sum('total_admis'),
            taux_reussite=Avg('taux_reussite'),
            moyenne_generale=Avg('moyenne_generale')
        ).order_by('-taux_reussite')
        
        return Response(stats_cisco)
    
    @action(detail=False, methods=['get'])
    def by_dren(self, request):
        """Statistiques par DREN"""
        queryset = self.filter_queryset(self.get_queryset())
        
        stats_dren = queryset.values('code_dren').annotate(
            total_cisco=Count('cisco', distinct=True),
            total_ecoles=Count('code_etab', distinct=True),
            total_eleves=Sum('total_eleves'),
            total_admis=Sum('total_admis'),
            taux_reussite=Avg('taux_reussite'),
            moyenne_generale=Avg('moyenne_generale')
        ).order_by('-taux_reussite')
        
        return Response(stats_dren)
    
    @action(detail=False, methods=['get'])
    def matieres_stats(self, request):
        """Statistiques par matière"""
        file_id = request.query_params.get('file')
        
        if not file_id:
            return Response({'error': 'File ID required'}, status=400)
        
        eleves = CEPEEleve.objects.filter(fichier_id=file_id)
        
        matieres_stats = {
            'malagasy': {
                'moyenne': eleves.exclude(malagasy__isnull=True).aggregate(avg=Avg('malagasy'))['avg'] or 0,
                'maximum': eleves.exclude(malagasy__isnull=True).aggregate(max=Max('malagasy'))['max'] or 0,
                'minimum': eleves.exclude(malagasy__isnull=True).aggregate(min=Min('malagasy'))['min'] or 0
            },
            'francais': {
                'moyenne': eleves.exclude(francais__isnull=True).aggregate(avg=Avg('francais'))['avg'] or 0,
                'maximum': eleves.exclude(francais__isnull=True).aggregate(max=Max('francais'))['max'] or 0,
                'minimum': eleves.exclude(francais__isnull=True).aggregate(min=Min('francais'))['min'] or 0
            },
            'SVT': {
                'moyenne': eleves.exclude(SVT__isnull=True).aggregate(avg=Avg('SVT'))['avg'] or 0,
                'maximum': eleves.exclude(SVT__isnull=True).aggregate(max=Max('SVT'))['max'] or 0,
                'minimum': eleves.exclude(SVT__isnull=True).aggregate(min=Min('SVT'))['min'] or 0
            },
            'TFM': {
                'moyenne': eleves.exclude(TFM__isnull=True).aggregate(avg=Avg('TFM'))['avg'] or 0,
                'maximum': eleves.exclude(TFM__isnull=True).aggregate(max=Max('TFM'))['max'] or 0,
                'minimum': eleves.exclude(TFM__isnull=True).aggregate(min=Min('TFM'))['min'] or 0
            },
            'geographie': {
                'moyenne': eleves.exclude(geographie__isnull=True).aggregate(avg=Avg('geographie'))['avg'] or 0,
                'maximum': eleves.exclude(geographie__isnull=True).aggregate(max=Max('geographie'))['max'] or 0,
                'minimum': eleves.exclude(geographie__isnull=True).aggregate(min=Min('geographie'))['min'] or 0
            }
        }
        
        return Response({'matieres': matieres_stats})
    
    @action(detail=False, methods=['get'])
    def export(self, request):
        """Exporter les statistiques en CSV"""
        queryset = self.filter_queryset(self.get_queryset())
        
        if not queryset.exists():
            return Response(
                {'detail': 'Aucune statistique à exporter'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = 'attachment; filename="statistiques_cepe.csv"'
        
        writer = csv.writer(response)
        
        writer.writerow([
            'Code_Etab', 'Nom_Etablissement', 'CISCO', 'Code_DREN',
            'Total_Eleves', 'Total_Presents', 'Total_Admis', 'Total_Ajournes',
            'Total_Refuses', 'Total_Absents', 'Taux_Presence', 'Taux_Reussite',
            'Moyenne_Generale', 'Moyenne_Malagasy', 'Moyenne_Francais',
            'Moyenne_SVT', 'Moyenne_TFM', 'Moyenne_Geographie',
            'Meilleure_Moyenne', 'Pire_Moyenne', 'Meilleur_Eleve',
            'NB_Tres_Bien', 'NB_Bien', 'NB_Assez_Bien', 'NB_Passable', 'NB_Non_Admis'
        ])
        
        for stat in queryset:
            writer.writerow([
                stat.code_etab,
                stat.nom_etablissement,
                stat.cisco or '',
                stat.code_dren or '',
                stat.total_eleves,
                stat.total_presents,
                stat.total_admis,
                stat.total_ajournes,
                stat.total_refuses,
                stat.total_absents,
                stat.taux_presence,
                stat.taux_reussite,
                stat.moyenne_generale,
                stat.moyenne_malagasy,
                stat.moyenne_francais,
                stat.moyenne_SVT,
                stat.moyenne_TFM,
                stat.moyenne_geographie,
                stat.meilleure_moyenne,
                stat.pire_moyenne,
                stat.meilleur_eleve,
                stat.nb_tres_bien,
                stat.nb_bien,
                stat.nb_assez_bien,
                stat.nb_passable,
                stat.nb_non_admis
            ])
        
        return response


# ==================== CEPE BULLETIN VIEWSET ====================

class CEPEBulletinViewSet(viewsets.ModelViewSet):
    """API pour les bulletins CEPE"""
    queryset = CEPEBulletin.objects.all()
    serializer_class = CEPEBulletinSerializer
    permission_classes = [AllowAny]


# ==================== UTILITY VIEWS ====================

@api_view(['GET'])
@permission_classes([AllowAny])
def api_status(request):
    """Vérifier l'état de l'API CEPE"""
    try:
        files_count = CEPEFile.objects.count()
        eleves_count = CEPEEleve.objects.count()
        stats_count = CEPEStatistique.objects.count()
        
        return Response({
            'status': 'ok',
            'timestamp': datetime.now().isoformat(),
            'data': {
                'fichiers': files_count,
                'eleves': eleves_count,
                'statistiques': stats_count
            }
        })
    except Exception as e:
        return Response({
            'status': 'error',
            'error': str(e)
        }, status=500)


# ==================== VUES SUPPLÉMENTAIRES POUR LES ENDPOINTS MANQUANTS ====================

@api_view(['GET'])
@permission_classes([AllowAny])
def global_stats_view(request):
    """Endpoint séparé pour les statistiques globales (alternative)"""
    try:
        # Statistiques globales des élèves
        total_eleves = CEPEEleve.objects.count()
        total_admis = CEPEEleve.objects.filter(decision='admis').count()
        total_ajournes = CEPEEleve.objects.filter(decision='ajourne').count()
        total_refuses = CEPEEleve.objects.filter(decision='refuse').count()
        
        taux_reussite = (total_admis / total_eleves * 100) if total_eleves > 0 else 0
        moyenne_generale = CEPEEleve.objects.aggregate(avg=Avg('moyenne'))['avg'] or 0
        
        # Distribution par sexe
        distribution_sexe = CEPEEleve.objects.values('sexe').annotate(
            count=Count('id'),
            moyenne=Avg('moyenne')
        )
        
        # Distribution par mention
        distribution_mention = CEPEEleve.objects.values('mention').annotate(
            count=Count('id')
        ).exclude(mention='')
        
        # Top 10 meilleurs élèves
        top_eleves = CEPEEleve.objects.order_by('-moyenne')[:10].values(
            'numero', 'ecole_origine', 'moyenne', 'mention', 'decision'
        )
        
        data = {
            'statistiques': {
                'total_eleves': total_eleves,
                'total_admis': total_admis,
                'total_ajournes': total_ajournes,
                'total_refuses': total_refuses,
                'taux_reussite': round(taux_reussite, 2),
                'moyenne_generale': round(moyenne_generale, 2)
            },
            'distribution_sexe': list(distribution_sexe),
            'distribution_mention': list(distribution_mention),
            'top_eleves': list(top_eleves)
        }
        
        return Response(data)
        
    except Exception as e:
        return Response({'error': str(e)}, status=500)