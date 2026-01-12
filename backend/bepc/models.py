# bepc/models.py
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from core.models import Etablissement

class BEPCFile(models.Model):
    """Fichier Excel BEPC avec vos colonnes spécifiques"""
    SERIE_CHOICES = [
        ('A', 'Série A (Lettres)'),
        ('C', 'Série C (Mathématiques)'),
        ('D', 'Série D (Sciences)'),
        ('TI', 'Technique Industrielle'),
        ('TT', 'Technique Tertiaire'),
    ]
    
    fichier = models.FileField(upload_to='bepc/excel_files/%Y/%m/%d/')
    nom_fichier = models.CharField(max_length=255)
    
    # Métadonnées
    annee = models.IntegerField()
    annee_scolaire = models.CharField(max_length=20, blank=True)  # anneescolaire
    serie = models.CharField(max_length=10, choices=SERIE_CHOICES, default='A')
    
    # Statistiques
    total_eleves = models.IntegerField(default=0)
    total_admis = models.IntegerField(default=0)
    total_ajournes = models.IntegerField(default=0)
    total_refuses = models.IntegerField(default=0)
    total_absents = models.IntegerField(default=0)
    taux_reussite = models.FloatField(default=0.0)
    moyenne_generale = models.FloatField(default=0.0)
    
    # Statut
    est_analyse = models.BooleanField(default=False)
    erreur_analyse = models.TextField(blank=True)
    
    date_upload = models.DateTimeField(auto_now_add=True)
    date_analyse = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'bepc_files'
        ordering = ['-date_upload']
    
    def __str__(self):
        return f"BEPC {self.serie} {self.annee} - {self.nom_fichier}"

class BEPCEleve(models.Model):
    """Élève BEPC avec toutes vos colonnes"""
    fichier = models.ForeignKey(BEPCFile, on_delete=models.CASCADE, related_name='eleves')
    
    # Identification
    numero = models.CharField(max_length=50, db_index=True)  # numero
    cdt_id = models.CharField(max_length=50, blank=True)     # cdt_id
    matricule = models.CharField(max_length=50, blank=True)  # xmatri
    sexe = models.CharField(max_length=1, choices=[('M', 'Masculin'), ('F', 'Féminin')])
    
    # Informations personnelles
    nom = models.CharField(max_length=100)                   # Tiré de cdt_id
    prenom = models.CharField(max_length=100, blank=True)
    date_naissance = models.DateField(null=True, blank=True)  # AnNaiss
    lieu_naissance = models.CharField(max_length=200, blank=True)  # Lieudenaissance
    adresse = models.TextField(blank=True)
    
    # Nationalité
    nationalite = models.CharField(max_length=100, blank=True)  # nationalité
    etranger = models.BooleanField(default=False)              # etranger
    
    # Handicap
    est_handicap = models.BooleanField(default=False)         # est_hyndicap
    handicap = models.CharField(max_length=100, blank=True)    # hyndicap
    
    # Établissement
    code_ecole = models.CharField(max_length=50, blank=True)  # code_ecole
    code_etab = models.CharField(max_length=50, db_index=True)  # code_etab
    ecole_origine = models.CharField(max_length=200, blank=True)  # ecoledorigine
    lycee = models.CharField(max_length=200, blank=True)      # lycee
    code_cisco = models.CharField(max_length=50, blank=True)  # code_cisco
    
    # Centre d'examen
    code_centred = models.CharField(max_length=50, blank=True)  # code_centred
    code_centre = models.CharField(max_length=50, blank=True)  # code_centre
    sous_centre_ecrit = models.CharField(max_length=100, blank=True)  # souscentreecrit
    numero_groupe = models.CharField(max_length=20, blank=True)  # N° groupe
    numero_salle = models.CharField(max_length=20, blank=True)  # N° Salle
    
    # Options
    option = models.CharField(max_length=100, blank=True)     # option
    langue = models.CharField(max_length=50, blank=True)      # langue
    epreuve_obligatoire = models.CharField(max_length=100, blank=True)  # epreuve obligatoire
    sich = models.CharField(max_length=100, blank=True)       # sich
    scauchoix = models.CharField(max_length=100, blank=True)  # scauchoix
    
    # Notes principales (sur 20)
    malagasy = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    francais = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    anglais = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    mathematiques = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    physique = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    science = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    histoire_geo = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    eps = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    bonus = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True, blank=True
    )
    
    # Résultats calculés
    total_bepc = models.FloatField()                           # total_bepc
    total_seconde = models.FloatField(null=True, blank=True)   # total_seconde
    moyenne_bepc = models.FloatField()                         # moyenne_bepc
    moyenne_seconde = models.FloatField(null=True, blank=True) # moyenne_seconde
    
    # Flags et décisions
    flag = models.CharField(max_length=50, blank=True)         # flag
    bepc = models.CharField(max_length=50, blank=True)         # bepc
    seconde = models.CharField(max_length=50, blank=True)      # seconde
    
    # Autres champs
    observation = models.CharField(max_length=500, blank=True)  # observation
    ordre_lycee = models.IntegerField(null=True, blank=True)   # ordre_lycee
    date_epreuve = models.DateField(null=True, blank=True)     # date d'epreuve
    filtre = models.CharField(max_length=100, blank=True)      # filtre
    code_correction = models.CharField(max_length=50, blank=True)  # Codecorrection
    infoIII = models.CharField(max_length=100, blank=True)     # infoIII
    date_naissance_etat = models.CharField(max_length=50, blank=True)  # Datenaissance_etat
    vers = models.IntegerField(null=True, blank=True)          # vers
    jour = models.IntegerField(null=True, blank=True)          # jour
    operateur = models.CharField(max_length=100, blank=True)   # operateur
    
    # Absences
    abs_malagasy = models.BooleanField(default=False)          # abs_malagasy
    abs_francais = models.BooleanField(default=False)          # abs_français
    abs_anglais = models.BooleanField(default=False)           # abs_anglais
    abs_physique = models.BooleanField(default=False)          # abs_physique
    abs_mathematiques = models.BooleanField(default=False)     # abs_math
    abs_histoire_geo = models.BooleanField(default=False)      # abs_histogeo
    abs_bonus = models.BooleanField(default=False)             # abs_bonus
    abs_science = models.BooleanField(default=False)           # abs_science
    
    # Champs calculés par nous
    decision = models.CharField(max_length=20, choices=[
        ('admis', 'Admis'),
        ('ajourne', 'Ajourné'),
        ('refuse', 'Refusé'),
        ('abscent', 'Abscent'),
    ], default='ajourne')
    
    mention = models.CharField(max_length=50, blank=True)
    rang_lycee = models.IntegerField(null=True, blank=True)
    rang_region = models.IntegerField(null=True, blank=True)
    serie_detectee = models.CharField(max_length=10, blank=True)  # Série détectée
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'bepc_eleves'
        ordering = ['rang_lycee', 'nom']
        indexes = [
            models.Index(fields=['numero']),
            models.Index(fields=['code_etab']),
            models.Index(fields=['moyenne_bepc']),
            models.Index(fields=['decision']),
            models.Index(fields=['serie_detectee']),
        ]
    
    def __str__(self):
        return f"{self.nom} - {self.code_etab} - {self.moyenne_bepc:.2f}"
    
    def detecter_serie(self):
        """Détecte la série basée sur les notes"""
        # Logique de détection basée sur les matières dominantes
        if self.mathematiques and self.physique:
            if self.mathematiques > self.francais and self.physique > self.histoire_geo:
                return 'C'  # Série scientifique
        if self.francais and self.histoire_geo:
            if self.francais > self.mathematiques and self.histoire_geo > self.science:
                return 'A'  # Série littéraire
        if self.science and self.mathematiques:
            if self.science > self.francais:
                return 'D'  # Série sciences
        return 'A'  # Par défaut
    
    def calculer_decision(self):
        """Calcule la décision basée sur la moyenne BEPC"""
        if self.moyenne_bepc is None:
            return 'ajourne'
        if self.moyenne_bepc >= 10:
            return 'admis'
        elif self.moyenne_bepc >= 5:
            return 'ajourne'
        else:
            return 'refuse'
    
    def calculer_mention(self):
        """Calcule la mention"""
        if self.moyenne_bepc is None or self.moyenne_bepc < 10:
            return ''
        if self.moyenne_bepc >= 16:
            return 'Très Bien'
        elif self.moyenne_bepc >= 14:
            return 'Bien'
        elif self.moyenne_bepc >= 12:
            return 'Assez Bien'
        elif self.moyenne_bepc >= 10:
            return 'Passable'
        return ''

class BEPCStatistique(models.Model):
    """Statistiques par lycée/série"""
    fichier = models.ForeignKey(BEPCFile, on_delete=models.CASCADE, related_name='statistiques')
    code_etab = models.CharField(max_length=50, db_index=True)
    nom_etablissement = models.CharField(max_length=200)
    code_cisco = models.CharField(max_length=50, blank=True)
    serie = models.CharField(max_length=10)  # Série A, C, D, etc.
    
    # Effectifs
    total_eleves = models.IntegerField()
    total_presents = models.IntegerField()
    total_admis = models.IntegerField()
    total_ajournes = models.IntegerField()
    total_refuses = models.IntegerField()
    total_absents = models.IntegerField()
    
    # Taux
    taux_presence = models.FloatField()
    taux_reussite = models.FloatField()
    taux_admission = models.FloatField()
    
    # Moyennes par matière
    moyenne_malagasy = models.FloatField()
    moyenne_francais = models.FloatField()
    moyenne_anglais = models.FloatField()
    moyenne_mathematiques = models.FloatField()
    moyenne_physique = models.FloatField()
    moyenne_science = models.FloatField()
    moyenne_histoire_geo = models.FloatField()
    moyenne_eps = models.FloatField()
    moyenne_bonus = models.FloatField()
    moyenne_generale = models.FloatField()
    
    # Meilleurs/plus faibles
    meilleure_moyenne = models.FloatField()
    pire_moyenne = models.FloatField()
    meilleur_eleve = models.CharField(max_length=200, blank=True)
    
    # Distribution des mentions
    nb_tres_bien = models.IntegerField(default=0)
    nb_bien = models.IntegerField(default=0)
    nb_assez_bien = models.IntegerField(default=0)
    nb_passable = models.IntegerField(default=0)
    nb_non_admis = models.IntegerField(default=0)
    
    # Classement
    rang_cisco = models.IntegerField(null=True, blank=True)
    rang_region = models.IntegerField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'bepc_statistiques'
        ordering = ['serie', 'rang_cisco']
        unique_together = ['fichier', 'code_etab', 'serie']

class BEPCBulletin(models.Model):
    """Bulletin BEPC"""
    fichier = models.ForeignKey(BEPCFile, on_delete=models.CASCADE, related_name='bulletins')
    code_etab = models.CharField(max_length=50)
    nom_etablissement = models.CharField(max_length=200)
    serie = models.CharField(max_length=10)
   
    
    fichier_pdf = models.FileField(upload_to='bepc/bulletins/%Y/%m/%d/')
    nom_bulletin = models.CharField(max_length=255)
    
    # Options de génération
    include_photo = models.BooleanField(default=False)
    include_signatures = models.BooleanField(default=True)
    include_details = models.BooleanField(default=True)
    format_bulletin = models.CharField(max_length=20, choices=[
        ('officiel', 'Format officiel BEPC'),
        ('simplifie', 'Format simplifié'),
        ('technique', 'Format technique'),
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
        db_table = 'bepc_bulletins'
        ordering = ['-date_generation']