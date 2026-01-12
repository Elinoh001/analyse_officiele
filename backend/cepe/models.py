# cepe/models.py
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from core.models import Etablissement


class CEPEFile(models.Model):
    """Fichier Excel CEPE avec vos colonnes spécifiques"""
  
    fichier = models.FileField(upload_to='cepe/excel_files/%Y/%m/%d/')
    nom_fichier = models.CharField(max_length=255)
    
    # Métadonnées
    annee = models.IntegerField()
    session = models.CharField(max_length=20, choices=[
        ('normale', 'Session normale'),
        ('rattrapage', 'Session de rattrapage'),
    ], default='normale')
    
    # Statistiques
    total_eleves = models.IntegerField(default=0)
    total_admis = models.IntegerField(default=0)
    total_ajournes = models.IntegerField(default=0)
    total_absents = models.IntegerField(default=0)
    taux_reussite = models.FloatField(default=0.0)
    moyenne_generale = models.FloatField(default=0.0)
    
    # Statut
    est_analyse = models.BooleanField(default=False)
    erreur_analyse = models.TextField(blank=True)
    
    date_upload = models.DateTimeField(auto_now_add=True)
    date_analyse = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'cepe_files'
        ordering = ['-date_upload']
    
    def __str__(self):
        return f"CEPE {self.annee} - {self.nom_fichier}"

class CEPEEleve(models.Model):
    """Élève CEPE avec toutes les colonnes de Note1"""
    fichier = models.ForeignKey(CEPEFile, on_delete=models.CASCADE, related_name='eleves')
    
    # Colonne A
    numero = models.CharField(max_length=50, db_index=True)  # Numero
    
    # Colonne B
    cdt_id = models.CharField(max_length=50, blank=True)  # cdt_id
    
    # Colonne C
    cisco = models.CharField(max_length=100, blank=True)  # cisco
    
    # Colonne D
    code_dren = models.CharField(max_length=50, blank=True)  # code_dren
    
    # Colonne E
    option = models.CharField(max_length=10, blank=True, null=True, verbose_name="Option")  # option
    
    # Colonne F
    centre_examen = models.CharField(max_length=200, blank=True)  # centre_examen
    
    # Colonne G
    sexe = models.CharField(max_length=1, choices=[('G', 'Garçon'), ('F', 'Fille')], default='G')  # sexe
    
    # Colonne H
    code_etab = models.CharField(max_length=50, db_index=True)  # code_etab
    
    # Colonne I
    ecole_origine = models.CharField(max_length=200, blank=True)  # ecoledorigine
    
    # Colonne J
    date_naissance = models.DateField(null=True, blank=True)  # Datenaissance
    
    # Colonne K
    lieu_naissance = models.CharField(max_length=200, blank=True)  # Lieudenaissance
    
    # Colonne L
    pere = models.CharField(max_length=200, blank=True)  # pere
    
    # Colonne M
    mere = models.CharField(max_length=200, blank=True)  # mere
    
    # Colonne N
    classe = models.CharField(max_length=20, default='CM2')  # classe
    
    # Colonne O
    adresse = models.TextField(blank=True)  # adresse
    
    # Colonne P
    code_centred = models.CharField(max_length=50, blank=True)  # code_centred
    
    # Colonne Q
    code_centre = models.CharField(max_length=50, blank=True)  # code_centre
    
    # Colonne R
    numero_salle = models.CharField(max_length=100, blank=True)  # N° Salle
    
    # Colonne S
    filtre = models.CharField(max_length=100, blank=True)  # filtre
    
    # Colonne T
    operation = models.CharField(max_length=100, blank=True)  # operation
    
    # Colonne U
    probleme = models.CharField(max_length=100, blank=True)  # probleme
    
    # Colonne V
    problemeC1 = models.FloatField(null=True, blank=True)  # problemeC1
    
    # Colonne W
    problemeC2 = models.FloatField(null=True, blank=True)  # problemeC2
    
    # Colonne X
    problemeC3 = models.FloatField(null=True, blank=True)  # problemeC3
    
    # Colonne Y
    SVT = models.FloatField(validators=[MinValueValidator(0), MaxValueValidator(20)], null=True, blank=True)  # SVT
    
    # Colonne Z
    TFM = models.FloatField(validators=[MinValueValidator(0), MaxValueValidator(20)], null=True, blank=True)  # TFM
    
    # Colonne AA
    malagasy = models.FloatField(validators=[MinValueValidator(0), MaxValueValidator(20)], null=True, blank=True)  # malagasy
    
    # Colonne AB - CORRECTION ICI : Rendre CharField pour accepter "malagasyRess" comme texte
    malagasyRess = models.CharField(max_length=50, blank=True, null=True)  # Changé de FloatField à CharField
    
    # Colonne AC
    malagasyC1 = models.FloatField(null=True, blank=True)  # malagasyC1
    
    # Colonne AD
    malagasyC2 = models.FloatField(null=True, blank=True)  # malagasyC2
    
    # Colonne AE
    malagasyC3 = models.FloatField(null=True, blank=True)  # malagasyC3
    
    # Colonne AF
    ml_fahazoana_lahatsoratra = models.FloatField(null=True, blank=True)  # ml_fahazoana_lahatsoratra
    
    # Colonne AG
    ml_fahalalana_akapoboeny = models.FloatField(null=True, blank=True)  # ml_fahalalana_akapoboeny
    
    # Colonne AH
    ml_fanabeazam_boho = models.FloatField(null=True, blank=True)  # ml_fanabeazam_boho
    
    # Colonne AI
    ml_fitsipika = models.FloatField(null=True, blank=True)  # ml_fitsipika
    
    # Colonne AJ
    ml_tsipelina = models.FloatField(null=True, blank=True)  # ml_tsipelina
    
    # Colonne AK
    ml_fanazarana_hanoratra = models.FloatField(null=True, blank=True)  # ml_fanazarana_hanoratra
    
    # Colonne AL
    francais = models.FloatField(validators=[MinValueValidator(0), MaxValueValidator(20)], null=True, blank=True)  # francais
    
    # Colonne AM - CORRECTION ICI aussi
    francaisRess = models.CharField(max_length=50, blank=True, null=True)  # Changé de FloatField à CharField
    
    # Colonne AN
    francaisC1 = models.FloatField(null=True, blank=True)  # francaisC1
    
    # Colonne AO
    francaisC2 = models.FloatField(null=True, blank=True)  # francaisC2
    
    # Colonne AP
    francaisC3 = models.FloatField(null=True, blank=True)  # francaisC3
    
    # Colonne AQ
    fr_comprehension = models.FloatField(null=True, blank=True)  # fr_comprehension
    
    # Colonne AR
    fr_vocabulaire = models.FloatField(null=True, blank=True)  # fr_vocabulaire
    
    # Colonne AS
    fr_grammaire = models.FloatField(null=True, blank=True)  # fr_grammaire
    
    # Colonne AT
    fr_orthographe = models.FloatField(null=True, blank=True)  # fr_orthographe
    
    # Colonne AU
    fr_conjugaison = models.FloatField(null=True, blank=True)  # fr_conjugaison
    
    # Colonne AV
    fr_expression_ecrite = models.FloatField(null=True, blank=True)  # fr_expression_ecrite
    
    # Colonne AW
    geographie = models.FloatField(validators=[MinValueValidator(0), MaxValueValidator(20)], null=True, blank=True)  # geographie
    
    # Colonne AX
    observation = models.CharField(max_length=500, blank=True)  # observation
    
    # Colonne AY
    groupe = models.CharField(max_length=50, blank=True)  # groupe
    
    # Colonne AZ
    sous_centre_ecrit = models.CharField(max_length=100, blank=True)  # souscentreecrit
    
    # Colonne BA
    date_naissance_etat = models.CharField(max_length=50, blank=True)  # Datenaissance_etat
    
    # Colonne BB
    nee_vers = models.BooleanField(default=False)  # nee_vers (False/True)
    
    # Colonne BC
    total = models.FloatField()  # total
    
    # Colonne BD
    moyenne = models.FloatField()  # moyenne
    
    # Colonne BE
    total_saisie = models.FloatField(null=True, blank=True)  # total_saisie
    
    # Colonne BF
    flag = models.CharField(max_length=50, blank=True)  # flag
    
    # Colonne BG
    cepe = models.CharField(max_length=50, blank=True)  # cepe
    
    # Colonne BH
    sixieme = models.CharField(max_length=50, blank=True)  # sixieme
    
    # Colonne BI
    num = models.IntegerField(null=True, blank=True)  # num
    
    # Colonne BJ
    ceg_acceuil = models.CharField(max_length=200, blank=True)  # ceg_acceuil
    
    # Colonne BK
    xmatri = models.CharField(max_length=50, blank=True)  # xmatri
    
    # Colonne BL
    jour = models.CharField(max_length=50, blank=True)  # jour
    
    # Colonne BM
    operateur = models.CharField(max_length=100, blank=True)  # operateur
    
    # Colonne BN
    abs_mlg = models.BooleanField(default=False)  # abs_mlg
    
    # Colonne BO
    abs_op = models.BooleanField(default=False)  # abs_op
    
    # Colonne BP
    abs_frc = models.BooleanField(default=False)  # abs_frc
    
    # Colonne BQ
    abs_pbm = models.BooleanField(default=False)  # abs_pbm
    
    # Colonne BR
    abs_svt = models.BooleanField(default=False)  # abs_svt
    
    # Colonne BS
    abs_tfm = models.BooleanField(default=False)  # abs_tfm
    
    # Colonne BT
    abs_geo = models.BooleanField(default=False)  # abs_geo
    
    # Colonne BU
    est_handicap = models.BooleanField(default=False)  # est_hyndicap
    
    # Colonne BV
    handicap = models.CharField(max_length=100, blank=True)  # hyndicap
    
    # Champs calculés par nous (non dans le fichier Excel)
    nom = models.CharField(max_length=100, blank=True)  # À extraire de cdt_id ou autre
    prenom = models.CharField(max_length=100, blank=True)
    
    decision = models.CharField(max_length=20, choices=[
        ('admis', 'Admis'),
        ('ajourne', 'Ajourné'),
        ('absent', 'Absent'),
        ('refuse', 'Refusé'),
    ], default='ajourne')
    
    mention = models.CharField(max_length=50, blank=True)
    rang_ecole = models.IntegerField(null=True, blank=True)
    rang_cisco = models.IntegerField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'cepe_eleves'
        ordering = ['rang_ecole', 'numero']
        indexes = [
            models.Index(fields=['numero']),
            models.Index(fields=['code_etab']),
            models.Index(fields=['moyenne']),
            models.Index(fields=['decision']),
            models.Index(fields=['cisco']),
            models.Index(fields=['cepe']),
        ]
    
    def __str__(self):
        return f"{self.numero} - {self.ecole_origine} - {self.moyenne}"
    
    def save(self, *args, **kwargs):
        """Override save pour nettoyer les données avant sauvegarde"""
        # Nettoyer les champs texte qui pourraient contenir des notes
        if self.malagasyRess and not isinstance(self.malagasyRess, (int, float)):
            try:
                # Essayer de convertir en float
                self.malagasyRess = float(str(self.malagasyRess).replace(',', '.'))
            except (ValueError, TypeError):
                # Si conversion impossible, mettre à None
                self.malagasyRess = None
        
        if self.francaisRess and not isinstance(self.francaisRess, (int, float)):
            try:
                self.francaisRess = float(str(self.francaisRess).replace(',', '.'))
            except (ValueError, TypeError):
                self.francaisRess = None
        
        # Calculer automatiquement la décision et mention
        if self.moyenne is not None:
            if self.moyenne >= 10:
                self.decision = 'admis'
                if self.moyenne >= 16:
                    self.mention = 'Très Bien'
                elif self.moyenne >= 14:
                    self.mention = 'Bien'
                elif self.moyenne >= 12:
                    self.mention = 'Assez Bien'
                elif self.moyenne >= 10:
                    self.mention = 'Passable'
                else:
                    self.mention = ''
            elif self.moyenne >= 5:
                self.decision = 'ajourne'
                self.mention = ''
            else:
                self.decision = 'refuse'
                self.mention = ''
        
        super().save(*args, **kwargs)
    
    def calculer_decision(self):
        """Calcule la décision basée sur la moyenne"""
        if self.moyenne >= 10:
            return 'admis'
        elif self.moyenne >= 5:
            return 'ajourne'
        else:
            return 'refuse'
    
    def calculer_mention(self):
        """Calcule la mention"""
        if self.moyenne >= 16:
            return 'Très Bien'
        elif self.moyenne >= 14:
            return 'Bien'
        elif self.moyenne >= 12:
            return 'Assez Bien'
        elif self.moyenne >= 10:
            return 'Passable'
        return ''

class CEPEStatistique(models.Model):
    """Statistiques par école/cisco"""
    fichier = models.ForeignKey(CEPEFile, on_delete=models.CASCADE, related_name='statistiques')
    code_etab = models.CharField(max_length=50, db_index=True)
    nom_etablissement = models.CharField(max_length=200)
    cisco = models.CharField(max_length=100, blank=True)
    code_dren = models.CharField(max_length=50, blank=True)
    
    # Effectifs
    total_eleves = models.IntegerField(default=0)
    total_presents = models.IntegerField(default=0)
    total_admis = models.IntegerField(default=0)
    total_ajournes = models.IntegerField(default=0)
    total_refuses = models.IntegerField(default=0)
    total_absents = models.IntegerField(default=0)
    
    # Taux
    taux_presence = models.FloatField(default=0.0)
    taux_reussite = models.FloatField(default=0.0)
    taux_admission = models.FloatField(default=0.0)
    
    # Moyennes
    moyenne_generale = models.FloatField(default=0.0)
    moyenne_malagasy = models.FloatField(default=0.0)
    moyenne_francais = models.FloatField(default=0.0)
    moyenne_SVT = models.FloatField(default=0.0)
    moyenne_TFM = models.FloatField(default=0.0)
    moyenne_geographie = models.FloatField(default=0.0)
    
    # Meilleurs/plus faibles
    meilleure_moyenne = models.FloatField(default=0.0)
    pire_moyenne = models.FloatField(default=0.0)
    meilleur_eleve = models.CharField(max_length=200, blank=True)
    
    # Distribution des mentions
    nb_tres_bien = models.IntegerField(default=0)
    nb_bien = models.IntegerField(default=0)
    nb_assez_bien = models.IntegerField(default=0)
    nb_passable = models.IntegerField(default=0)
    nb_non_admis = models.IntegerField(default=0)
    
    # Classement
    rang_cisco = models.IntegerField(null=True, blank=True)
    rang_dren = models.IntegerField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'cepe_statistiques'
        ordering = ['rang_cisco']
        unique_together = ['fichier', 'code_etab']

class CEPEBulletin(models.Model):
    """Bulletin CEPE"""
    fichier = models.ForeignKey(CEPEFile, on_delete=models.CASCADE, related_name='bulletins')
    code_etab = models.CharField(max_length=50)
    nom_etablissement = models.CharField(max_length=200)
   
    
    fichier_pdf = models.FileField(upload_to='cepe/bulletins/%Y/%m/%d/', blank=True)
    nom_bulletin = models.CharField(max_length=255)
    
    # Options de génération
    include_photo = models.BooleanField(default=False)
    include_signatures = models.BooleanField(default=True)
    include_details = models.BooleanField(default=True)
    format_bulletin = models.CharField(max_length=20, choices=[
        ('officiel', 'Format officiel CEPE'),
        ('simplifie', 'Format simplifié'),
        ('personnalise', 'Format personnalisé'),
    ], default='officiel')
    
    # Paramètres
    langue = models.CharField(max_length=10, choices=[
        ('mg', 'Malagasy'),
        ('fr', 'Français'),
    ], default='fr')
    
    # Métadonnées
    nombre_pages = models.IntegerField(default=1)
    nombre_eleves = models.IntegerField(default=0)
    date_generation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'cepe_bulletins'
        ordering = ['-date_generation']