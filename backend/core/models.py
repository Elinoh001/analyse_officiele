# core/models.py
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Region(models.Model):
    """Région administrative"""
    code = models.CharField(max_length=10, unique=True)
    nom = models.CharField(max_length=100)
    chef_lieu = models.CharField(max_length=100)
    
    class Meta:
        db_table = 'regions'
        verbose_name = 'Région'
        verbose_name_plural = 'Régions'
    
    def __str__(self):
        return f"{self.nom} ({self.code})"

class Departement(models.Model):
    """Département"""
    code = models.CharField(max_length=10, unique=True)
    nom = models.CharField(max_length=100)
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name='departements')
    
    class Meta:
        db_table = 'departements'
        verbose_name = 'Département'
        verbose_name_plural = 'Départements'
    
    def __str__(self):
        return f"{self.nom} ({self.code})"

class Etablissement(models.Model):
    """Établissement scolaire"""
    TYPE_CHOICES = [
        ('primaire', 'École Primaire'),
        ('college', 'Collège'),
        ('lycee', 'Lycée'),
    ]
    
    code = models.CharField(max_length=20, unique=True)
    nom = models.CharField(max_length=200)
    type_etablissement = models.CharField(max_length=20, choices=TYPE_CHOICES)
    
    # Localisation
    adresse = models.TextField()
    commune = models.CharField(max_length=100)
    departement = models.ForeignKey(Departement, on_delete=models.SET_NULL, null=True, related_name='etablissements')
    
    # Contact
    telephone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    directeur = models.CharField(max_length=100, blank=True)
    
    # Capacité
    nombre_classes = models.IntegerField(default=0)
    capacite_accueil = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'etablissements'
        ordering = ['nom']
    
    def __str__(self):
        return f"{self.nom} ({self.code})"