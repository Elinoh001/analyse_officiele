from rest_framework import serializers
from .models import BEPCFile, BEPCEleve, BEPCStatistique, BEPCBulletin

class BEPCFileSerializer(serializers.ModelSerializer):
    fichier_url = serializers.SerializerMethodField()
    statut = serializers.SerializerMethodField()
    serie_display = serializers.CharField(source='get_serie_display', read_only=True)
    
    class Meta:
        model = BEPCFile
        fields = [
            'id', 'fichier', 'fichier_url', 'nom_fichier',
            'annee', 'annee_scolaire', 'serie', 'serie_display',
            'total_eleves', 'total_admis', 'total_ajournes', 'total_refuses', 'total_absents',
            'taux_reussite', 'moyenne_generale', 'est_analyse', 'erreur_analyse',
            'statut', 'date_upload', 'date_analyse'
        ]
        read_only_fields = [
            'nom_fichier', 'est_analyse', 'date_upload', 'date_analyse'
        ]
    
    def get_fichier_url(self, obj):
        request = self.context.get('request')
        if obj.fichier and request:
            return request.build_absolute_uri(obj.fichier.url)
        return None
    
    def get_statut(self, obj):
        if obj.est_analyse:
            return 'analysé'
        elif obj.erreur_analyse:
            return 'erreur'
        return 'en attente'

class BEPCEleveSerializer(serializers.ModelSerializer):
    statut = serializers.SerializerMethodField()
    mention_display = serializers.SerializerMethodField()
    decision_display = serializers.SerializerMethodField()
    serie_display = serializers.SerializerMethodField()
    
    class Meta:
        model = BEPCEleve
        fields = [
            # Identification
            'id', 'numero', 'cdt_id', 'matricule', 'sexe',
            'nom', 'prenom', 'date_naissance', 'lieu_naissance',
            'adresse', 'nationalite', 'etranger',
            'est_handicap', 'handicap',
            
            # Établissement
            'code_ecole', 'code_etab', 'ecole_origine', 'lycee', 'code_cisco',
            
            # Centre d'examen
            'code_centred', 'code_centre', 'sous_centre_ecrit',
            'numero_groupe', 'numero_salle',
            
            # Options
            'option', 'langue', 'epreuve_obligatoire', 'sich', 'scauchoix',
            
            # Notes principales
            'malagasy', 'francais', 'anglais', 'mathematiques',
            'physique', 'science', 'histoire_geo', 'eps', 'bonus',
            
            # Résultats
            'total_bepc', 'total_seconde', 'moyenne_bepc', 'moyenne_seconde',
            'decision', 'mention', 'statut', 'mention_display', 'decision_display',
            'rang_lycee', 'rang_region', 'serie_detectee', 'serie_display',
            
            # Flags
            'flag', 'bepc', 'seconde',
            
            # Absences
            'abs_malagasy', 'abs_francais', 'abs_anglais', 'abs_physique',
            'abs_mathematiques', 'abs_histoire_geo', 'abs_bonus', 'abs_science',
            
            # Autres
            'observation', 'ordre_lycee', 'date_epreuve', 'created_at'
        ]
    
    def get_statut(self, obj):
        if obj.decision == 'admis':
            return 'Admis'
        elif obj.decision == 'ajourne':
            return 'Ajourné'
        elif obj.decision == 'refuse':
            return 'Refusé'
        return 'Absent'
    
    def get_mention_display(self, obj):
        return obj.mention if obj.mention else 'Non admis'
    
    def get_decision_display(self, obj):
        return obj.get_decision_display()
    
    def get_serie_display(self, obj):
        # Affiche la série de manière lisible
        series = {
            'A': 'Série A (Lettres)',
            'C': 'Série C (Mathématiques)',
            'D': 'Série D (Sciences)',
            'TI': 'Technique Industrielle',
            'TT': 'Technique Tertiaire',
        }
        return series.get(obj.serie_detectee, obj.serie_detectee)

class BEPCStatistiqueSerializer(serializers.ModelSerializer):
    serie_display = serializers.SerializerMethodField()
    
    class Meta:
        model = BEPCStatistique
        fields = [
            'id', 'code_etab', 'nom_etablissement', 'code_cisco', 'serie', 'serie_display',
            'total_eleves', 'total_presents', 'total_admis', 'total_ajournes',
            'total_refuses', 'total_absents',
            'taux_presence', 'taux_reussite', 'taux_admission',
            'moyenne_generale',
            'moyenne_malagasy', 'moyenne_francais', 'moyenne_anglais',
            'moyenne_mathematiques', 'moyenne_physique', 'moyenne_science',
            'moyenne_histoire_geo', 'moyenne_eps', 'moyenne_bonus',
            'meilleure_moyenne', 'pire_moyenne', 'meilleur_eleve',
            'nb_tres_bien', 'nb_bien', 'nb_assez_bien', 'nb_passable', 'nb_non_admis',
            'rang_cisco', 'rang_region', 'created_at'
        ]
    
    def get_serie_display(self, obj):
        series = {
            'A': 'Série A',
            'C': 'Série C',
            'D': 'Série D',
            'TI': 'Technique Industrielle',
            'TT': 'Technique Tertiaire',
        }
        return series.get(obj.serie, obj.serie)

class BEPCBulletinSerializer(serializers.ModelSerializer):
    fichier = BEPCFileSerializer(read_only=True)
    fichier_url = serializers.SerializerMethodField()
    serie_display = serializers.SerializerMethodField()
    
    class Meta:
        model = BEPCBulletin
        fields = [
            'id', 'fichier', 'code_etab', 'nom_etablissement', 'serie', 'serie_display',
            'fichier_pdf', 'fichier_url', 'nom_bulletin',
            'include_photo', 'include_signatures', 'include_details',
            'format_bulletin', 'langue',
            'nombre_pages', 'nombre_eleves', 'date_generation'
        ]
    
    def get_fichier_url(self, obj):
        request = self.context.get('request')
        if obj.fichier_pdf and request:
            return request.build_absolute_uri(obj.fichier_pdf.url)
        return None
    
    def get_serie_display(self, obj):
        series = {
            'A': 'Série A',
            'C': 'Série C',
            'D': 'Série D',
            'TI': 'Technique Industrielle',
            'TT': 'Technique Tertiaire',
        }
        return series.get(obj.serie, obj.serie)