# cepe/serializers.py
from rest_framework import serializers
from .models import CEPEFile, CEPEEleve, CEPEStatistique, CEPEBulletin

class CEPEFileSerializer(serializers.ModelSerializer):
    fichier_url = serializers.SerializerMethodField()
    statut = serializers.SerializerMethodField()
    
    class Meta:
        model = CEPEFile
        fields = [
            'id', 'fichier', 'fichier_url', 'nom_fichier',
            'annee', 'session',
            'total_eleves', 'total_admis', 'total_ajournes', 'total_absents',
            'taux_reussite', 'moyenne_generale', 'est_analyse', 'erreur_analyse',
            'statut', 'date_upload', 'date_analyse'
        ]
        read_only_fields = [
            'nom_fichier', 'est_analyse', 'date_upload', 'date_analyse',
            'total_eleves', 'total_admis', 'total_ajournes', 'total_absents',
            'taux_reussite', 'moyenne_generale', 'erreur_analyse'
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

class CEPEEleveSerializer(serializers.ModelSerializer):
    statut = serializers.SerializerMethodField()
    mention_display = serializers.SerializerMethodField()
    decision_display = serializers.SerializerMethodField()
    fichier_nom = serializers.SerializerMethodField()
    
    # Override les champs problématiques pour les rendre lisibles
    malagasyRess_display = serializers.SerializerMethodField()
    francaisRess_display = serializers.SerializerMethodField()
    
    class Meta:
        model = CEPEEleve
        fields = [
            # Identification de base
            'id', 'numero', 'cdt_id', 'sexe',
            'nom', 'prenom', 'date_naissance', 'lieu_naissance',
            'pere', 'mere', 'adresse', 'est_handicap', 'handicap',
            
            # Établissement
            'cisco', 'code_dren', 'code_etab', 'ecole_origine', 'classe',
            
            # Centre d'examen
            'centre_examen', 'code_centred', 'code_centre',
            'sous_centre_ecrit', 'numero_salle',
            
            # Options et opérations
            'option', 'operation', 'operateur',
            
            # Notes principales (colonnes de l'Excel)
            'malagasy', 'malagasyRess', 'malagasyRess_display', 
            'francais', 'francaisRess', 'francaisRess_display',
            'SVT', 'TFM', 'geographie',
            
            # Sous-notes malagasy
            'malagasyC1', 'malagasyC2', 'malagasyC3',
            'ml_fahazoana_lahatsoratra', 'ml_fahalalana_akapoboeny',
            'ml_fanabeazam_boho', 'ml_fitsipika', 'ml_tsipelina',
            'ml_fanazarana_hanoratra',
            
            # Sous-notes français
            'francaisC1', 'francaisC2', 'francaisC3',
            'fr_comprehension', 'fr_vocabulaire', 'fr_grammaire',
            'fr_orthographe', 'fr_conjugaison', 'fr_expression_ecrite',
            
            # Problèmes
            'probleme', 'problemeC1', 'problemeC2', 'problemeC3',
            
            # Résultats
            'total', 'moyenne', 'total_saisie', 'decision', 'mention',
            'statut', 'mention_display', 'decision_display',
            'rang_ecole', 'rang_cisco',
            
            # Flags
            'flag', 'cepe', 'sixieme', 'ceg_acceuil',
            
            # Matricule et jour
            'xmatri', 'jour',
            
            # Absences
            'abs_mlg', 'abs_op', 'abs_frc', 'abs_pbm', 'abs_svt', 'abs_tfm', 'abs_geo',
            
            # Autres champs du modèle
            'filtre', 'observation', 'groupe',
            'date_naissance_etat', 'nee_vers', 'num',
            
            # Fichier source
            'fichier_nom',
            
            # Champs calculés
            'created_at'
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
    
    def get_fichier_nom(self, obj):
        return obj.fichier.nom_fichier if obj.fichier else ''
    
    def get_malagasyRess_display(self, obj):
        """Retourne malagasyRess formaté"""
        try:
            if obj.malagasyRess is None:
                return ''
            # Si c'est un float/number, formater
            if isinstance(obj.malagasyRess, (int, float)):
                return f"{obj.malagasyRess:.2f}"
            # Sinon retourner tel quel
            return str(obj.malagasyRess)
        except:
            return str(obj.malagasyRess) if obj.malagasyRess else ''
    
    def get_francaisRess_display(self, obj):
        """Retourne francaisRess formaté"""
        try:
            if obj.francaisRess is None:
                return ''
            if isinstance(obj.francaisRess, (int, float)):
                return f"{obj.francaisRess:.2f}"
            return str(obj.francaisRess)
        except:
            return str(obj.francaisRess) if obj.francaisRess else ''
    
    def to_representation(self, instance):
        """Override pour nettoyer les données avant sérialisation"""
        data = super().to_representation(instance)
        
        # Nettoyer les champs qui pourraient avoir des valeurs textuelles
        float_fields = [
            'malagasy', 'francais', 'SVT', 'TFM', 'geographie',
            'malagasyC1', 'malagasyC2', 'malagasyC3',
            'francaisC1', 'francaisC2', 'francaisC3',
            'problemeC1', 'problemeC2', 'problemeC3',
            'ml_fahazoana_lahatsoratra', 'ml_fahalalana_akapoboeny',
            'ml_fanabeazam_boho', 'ml_fitsipika', 'ml_tsipelina',
            'ml_fanazarana_hanoratra',
            'fr_comprehension', 'fr_vocabulaire', 'fr_grammaire',
            'fr_orthographe', 'fr_conjugaison', 'fr_expression_ecrite'
        ]
        
        for field in float_fields:
            if field in data and data[field] is not None:
                try:
                    # S'assurer que c'est un float
                    if isinstance(data[field], str):
                        data[field] = float(data[field])
                    # Arrondir à 2 décimales
                    data[field] = round(float(data[field]), 2)
                except (ValueError, TypeError):
                    # En cas d'erreur, mettre à None
                    data[field] = None
        
        # Arrondir moyenne et total
        if data.get('moyenne'):
            data['moyenne'] = round(float(data['moyenne']), 2)
        if data.get('total'):
            data['total'] = round(float(data['total']), 2)
        
        return data

class CEPEStatistiqueSerializer(serializers.ModelSerializer):
    class Meta:
        model = CEPEStatistique
        fields = [
            'id', 'code_etab', 'nom_etablissement', 'cisco', 'code_dren',
            'total_eleves', 'total_presents', 'total_admis', 'total_ajournes',
            'total_refuses', 'total_absents',
            'taux_presence', 'taux_reussite', 'taux_admission',
            'moyenne_generale',
            'moyenne_malagasy', 'moyenne_francais', 'moyenne_SVT', 'moyenne_TFM',
            'moyenne_geographie',
            'meilleure_moyenne', 'pire_moyenne', 'meilleur_eleve',
            'nb_tres_bien', 'nb_bien', 'nb_assez_bien', 'nb_passable', 'nb_non_admis',
            'rang_cisco', 'rang_dren', 'created_at'
        ]

class CEPEBulletinSerializer(serializers.ModelSerializer):
    fichier = CEPEFileSerializer(read_only=True)
    fichier_url = serializers.SerializerMethodField()
    
    class Meta:
        model = CEPEBulletin
        fields = [
            'id', 'fichier', 'code_etab', 'nom_etablissement',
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