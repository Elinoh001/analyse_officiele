# bepc/services/excel_processor.py
import pandas as pd
import numpy as np
import os
from datetime import datetime
from django.db import transaction
from ..models import BEPCFile, BEPCEleve, BEPCStatistique

class BEPCExcelProcessor:
    """Processeur Excel spécialisé pour le format BEPC de Madagascar"""
    
    def __init__(self, file_path):
        self.file_path = file_path
        self.file_name = os.path.basename(file_path)
        
    def process(self):
        """Traite le fichier Excel BEPC"""
        result = {
            'file_name': self.file_name,
            'processed_at': datetime.now().isoformat(),
            'eleves_count': 0,
            'lycees_count': 0,
            'series_count': {},
            'statistiques': [],
            'summary': {},
            'errors': []
        }
        
        try:
            # Lire le fichier Excel avec multi-feuilles
            xls = pd.ExcelFile(self.file_path)
            print(f"✅ Fichier chargé. Feuilles disponibles : {xls.sheet_names}")

            # Chercher la feuille contenant les résultats des élèves
            target_sheet = None
            for sheet in xls.sheet_names:
                if 'note' in sheet.lower() or 'resultat' in sheet.lower():
                    target_sheet = sheet
                    break
            if target_sheet is None:
                target_sheet = xls.sheet_names[0]  # Fallback sur la première si pas trouvé
                print(f"⚠️ Aucune feuille 'Note' trouvée, utilisation de : {target_sheet}")

            # Lire la bonne feuille
            df = pd.read_excel(xls, sheet_name=target_sheet)
            print(f"📊 Feuille sélectionnée : '{target_sheet}' → {len(df)} lignes, {len(df.columns)} colonnes")
            
            # Normaliser les noms de colonnes
            df.columns = self.normalize_column_names(df.columns)
            
            # Vérifier les colonnes requises
            required_columns = ['numero', 'code_etab', 'total_bepc', 'moyenne_bepc']
            missing_columns = [col for col in required_columns if col not in df.columns]
            
            if missing_columns:
                raise ValueError(f"Colonnes manquantes: {', '.join(missing_columns)}")
            
            # Détecter la série (si non spécifiée)
            serie = self.detect_serie_from_data(df)
            result['serie_detectee'] = serie
            
            # Traiter chaque ligne (élève)
            eleves_data = []
            for idx, row in df.iterrows():
                try:
                    eleve_data = self.process_row(row, serie)
                    eleves_data.append(eleve_data)
                except Exception as e:
                    result['errors'].append(f"Ligne {idx+2}: {str(e)}")
            
            result['eleves_count'] = len(eleves_data)
            
            # Calculer les statistiques par lycée et série
            statistiques = self.calculate_statistics(df, serie)
            result['statistiques'] = statistiques
            result['lycees_count'] = len(statistiques)
            
            # Compter les séries
            series_counts = {}
            for stat in statistiques:
                serie_stat = stat['serie']
                series_counts[serie_stat] = series_counts.get(serie_stat, 0) + 1
            result['series_count'] = series_counts
            
            # Calculer le résumé général
            result['summary'] = self.calculate_summary(df, statistiques, serie)
            
            return {
                'success': True,
                'data': result,
                'eleves_data': eleves_data,
                'statistiques_data': statistiques
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'data': result
            }
    
    def normalize_column_names(self, columns):
        """Normalise les noms de colonnes"""
        normalized = []
        for col in columns:
            # Supprimer les espaces et caractères spéciaux
            col = str(col).strip()
            col = col.replace(' ', '_').replace('-', '_').replace('.', '_').replace('/', '_')
            col = col.replace('°', '').replace('é', 'e').replace('è', 'e').replace('ê', 'e')
            col = col.replace('à', 'a').replace('â', 'a').replace('ç', 'c')
            col = col.replace('ï', 'i').replace('î', 'i')
            col = col.replace('ù', 'u').replace('û', 'u')
            col = col.lower()
            normalized.append(col)
        return normalized
    
    def detect_serie_from_data(self, df):
        """Détecte la série dominante dans les données"""
        # Vérifier la colonne 'option' si elle existe
        if 'option' in df.columns:
            options = df['option'].dropna().unique()
            for option in options:
                option_str = str(option).upper()
                if 'A' in option_str:
                    return 'A'
                elif 'C' in option_str:
                    return 'C'
                elif 'D' in option_str:
                    return 'D'
                elif 'TI' in option_str:
                    return 'TI'
                elif 'TT' in option_str:
                    return 'TT'
        
        # Sinon, détecter par les matières
        matieres = {
            'mathematiques': 'math' if 'math' in df.columns else None,
            'physique': 'physique' if 'physique' in df.columns else None,
            'francais': 'francais' if 'francais' in df.columns else None,
            'histoire_geo': 'histogeo' if 'histogeo' in df.columns else None,
        }
        
        # Vérifier les moyennes par matière
        for matiere, colonne in matieres.items():
            if colonne and colonne in df.columns:
                avg = df[colonne].mean()
                if not pd.isna(avg):
                    if matiere in ['mathematiques', 'physique'] and avg > 10:
                        return 'C'  # Série scientifique
                    elif matiere in ['francais', 'histoire_geo'] and avg > 10:
                        return 'A'  # Série littéraire
        
        return 'A'  # Par défaut série A
    
    def process_row(self, row, serie):
        """Traite une ligne (un élève)"""
        # Extraire les données de base
        eleve_data = {
            'numero': str(row.get('numero', '')).strip(),
            'cdt_id': str(row.get('cdt_id', '')).strip(),
            'matricule': str(row.get('xmatri', '')).strip(),
            'sexe': self.normalize_sexe(row.get('sexe')),
            
            # Informations personnelles
            'nom': self.extract_nom(str(row.get('cdt_id', ''))),
            'prenom': self.extract_prenom(str(row.get('cdt_id', ''))),
            'date_naissance': self.parse_date(row.get('annaiss')),
            'lieu_naissance': str(row.get('lieudenaissance', '')).strip(),
            'adresse': str(row.get('adresse', '')).strip(),
            
            # Nationalité
            'nationalite': str(row.get('nationalite', '')).strip(),
            'etranger': self.parse_bool(row.get('etranger')),
            
            # Handicap
            'est_handicap': self.parse_bool(row.get('est_hyndicap')),
            'handicap': str(row.get('hyndicap', '')).strip(),
            
            # Établissement
            'code_ecole': str(row.get('code_ecole', '')).strip(),
            'code_etab': str(row.get('code_etab', '')).strip(),
            'ecole_origine': str(row.get('ecoledorigine', '')).strip(),
            'lycee': str(row.get('lycee', '')).strip(),
            'code_cisco': str(row.get('code_cisco', '')).strip(),
            
            # Centre d'examen
            'code_centred': str(row.get('code_centred', '')).strip(),
            'code_centre': str(row.get('code_centre', '')).strip(),
            'sous_centre_ecrit': str(row.get('souscentreecrit', '')).strip(),
            'numero_groupe': str(row.get('n__groupe', '')).strip(),
            'numero_salle': str(row.get('n__salle', '')).strip(),
            
            # Options
            'option': str(row.get('option', '')).strip(),
            'langue': str(row.get('langue', '')).strip(),
            'epreuve_obligatoire': str(row.get('epreuve_obligatoire', '')).strip(),
            'sich': str(row.get('sich', '')).strip(),
            'scauchoix': str(row.get('scauchoix', '')).strip(),
            
            # Notes principales
            'malagasy': self.parse_float(row.get('malagasy')),
            'francais': self.parse_float(row.get('francais')),
            'anglais': self.parse_float(row.get('anglais')),
            'mathematiques': self.parse_float(row.get('math')),
            'physique': self.parse_float(row.get('physique')),
            'science': self.parse_float(row.get('science')),
            'histoire_geo': self.parse_float(row.get('histogeo')),
            'eps': self.parse_float(row.get('eps')),
            'bonus': self.parse_float(row.get('bonus')),
            
            # Résultats
            'total_bepc': self.parse_float(row.get('total_bepc')),
            'total_seconde': self.parse_float(row.get('total_seconde')),
            'moyenne_bepc': self.parse_float(row.get('moyenne_bepc')),
            'moyenne_seconde': self.parse_float(row.get('moyenne_seconde')),
            
            # Flags
            'flag': str(row.get('flag', '')).strip(),
            'bepc': str(row.get('bepc', '')).strip(),
            'seconde': str(row.get('seconde', '')).strip(),
            
            # Autres
            'observation': str(row.get('observation', '')).strip(),
            'ordre_lycee': self.parse_int(row.get('ordre_lycee')),
            'date_epreuve': self.parse_date(row.get('date_d_epreuve')),
            'filtre': str(row.get('filtre', '')).strip(),
            'code_correction': str(row.get('codecorrection', '')).strip(),
            'infoIII': str(row.get('infoiii', '')).strip(),
            'date_naissance_etat': str(row.get('datenaissance_etat', '')).strip(),
            'vers': self.parse_int(row.get('vers')),
            'jour': self.parse_int(row.get('jour')),
            'operateur': str(row.get('operateur', '')).strip(),
            
            # Absences
            'abs_malagasy': self.parse_bool(row.get('abs_malagasy')),
            'abs_francais': self.parse_bool(row.get('abs_francais')),
            'abs_anglais': self.parse_bool(row.get('abs_anglais')),
            'abs_physique': self.parse_bool(row.get('abs_physique')),
            'abs_mathematiques': self.parse_bool(row.get('abs_math')),
            'abs_histoire_geo': self.parse_bool(row.get('abs_histogeo')),
            'abs_bonus': self.parse_bool(row.get('abs_bonus')),
            'abs_science': self.parse_bool(row.get('abs_science')),
            
            # Série
            'serie_detectee': serie,
        }
        
        # Détecter série individuelle si possible
        eleve_serie = self.detect_serie_eleve(eleve_data)
        if eleve_serie:
            eleve_data['serie_detectee'] = eleve_serie
        
        # Calculer la décision et mention
        eleve_data['decision'] = self.calculate_decision(eleve_data['moyenne_bepc'])
        eleve_data['mention'] = self.calculate_mention(eleve_data['moyenne_bepc'])
        
        return eleve_data
    
    def detect_serie_eleve(self, eleve_data):
        """Détecte la série pour un élève spécifique"""
        # Basé sur l'option
        option = eleve_data.get('option', '').upper()
        if 'A' in option:
            return 'A'
        elif 'C' in option:
            return 'C'
        elif 'D' in option:
            return 'D'
        elif 'TI' in option:
            return 'TI'
        elif 'TT' in option:
            return 'TT'
        
        # Basé sur les notes dominantes
        maths = eleve_data.get('mathematiques', 0) or 0
        physique = eleve_data.get('physique', 0) or 0
        francais = eleve_data.get('francais', 0) or 0
        histoire = eleve_data.get('histoire_geo', 0) or 0
        
        if maths > francais and physique > histoire:
            return 'C'  # Série scientifique
        elif francais > maths and histoire > physique:
            return 'A'  # Série littéraire
        elif eleve_data.get('science', 0) and eleve_data.get('science', 0) > 10:
            return 'D'  # Série sciences
        
        return 'A'  # Par défaut
    
    def normalize_sexe(self, sexe):
        """Normalise le sexe"""
        if pd.isna(sexe):
            return 'M'
        sexe = str(sexe).strip().upper()
        if sexe in ['M', 'MASCULIN', 'GARÇON', 'GARCON', 'G']:
            return 'M'
        elif sexe in ['F', 'FEMININ', 'FILLE', 'F']:
            return 'F'
        return 'M'
    
    def extract_nom(self, cdt_id):
        """Extrait le nom du cdt_id (format: NOM Prenom)"""
        if pd.isna(cdt_id):
            return 'INCONNU'
        parts = str(cdt_id).strip().split()
        return parts[0] if parts else 'INCONNU'
    
    def extract_prenom(self, cdt_id):
        """Extrait le prénom du cdt_id"""
        if pd.isna(cdt_id):
            return ''
        parts = str(cdt_id).strip().split()
        return ' '.join(parts[1:]) if len(parts) > 1 else ''
    
    def parse_date(self, value):
        """Parse une date"""
        if pd.isna(value):
            return None
        try:
            return pd.to_datetime(value).date()
        except:
            return None
    
    def parse_float(self, value):
        """Parse un float"""
        if pd.isna(value):
            return None
        try:
            return float(value)
        except:
            return None
    
    def parse_int(self, value):
        """Parse un int"""
        if pd.isna(value):
            return None
        try:
            return int(float(value))
        except:
            return None
    
    def parse_bool(self, value):
        """Parse un booléen"""
        if pd.isna(value):
            return False
        value = str(value).strip().lower()
        return value in ['1', 'true', 'vrai', 'oui', 'yes', 'o', 'v']
    
    def calculate_decision(self, moyenne):
        """Calcule la décision pour BEPC"""
        if moyenne is None:
            return 'ajourne'
        if moyenne >= 10:
            return 'admis'
        elif moyenne >= 5:
            return 'ajourne'
        else:
            return 'refuse'
    
    def calculate_mention(self, moyenne):
        """Calcule la mention pour BEPC"""
        if moyenne is None or moyenne < 10:
            return ''
        if moyenne >= 16:
            return 'Très Bien'
        elif moyenne >= 14:
            return 'Bien'
        elif moyenne >= 12:
            return 'Assez Bien'
        elif moyenne >= 10:
            return 'Passable'
        return ''
    
    def calculate_statistics(self, df, serie_globale):
        """Calcule les statistiques par lycée et série"""
        if 'code_etab' not in df.columns:
            return []
        
        stats_list = []
        grouped = df.groupby('code_etab')
        
        for code_etab, group in grouped:
            # Nom du lycée
            nom_lycee = ''
            if 'lycee' in group.columns:
                nom_lycee = group['lycee'].iloc[0] if not pd.isna(group['lycee'].iloc[0]) else ''
            elif 'ecoledorigine' in group.columns:
                nom_lycee = group['ecoledorigine'].iloc[0] if not pd.isna(group['ecoledorigine'].iloc[0]) else ''
            
            # Code CISCO
            code_cisco = ''
            if 'code_cisco' in group.columns:
                code_cisco = group['code_cisco'].iloc[0] if not pd.isna(group['code_cisco'].iloc[0]) else ''
            
            # Détecter les séries dans ce lycée
            series_lycee = set()
            if 'option' in group.columns:
                for option in group['option'].dropna():
                    option_str = str(option).upper()
                    if 'A' in option_str:
                        series_lycee.add('A')
                    elif 'C' in option_str:
                        series_lycee.add('C')
                    elif 'D' in option_str:
                        series_lycee.add('D')
                    elif 'TI' in option_str:
                        series_lycee.add('TI')
                    elif 'TT' in option_str:
                        series_lycee.add('TT')
            
            if not series_lycee:
                series_lycee = {serie_globale}
            
            # Statistiques par série
            for serie in series_lycee:
                # Filtrer par série (basé sur l'option)
                if 'option' in group.columns:
                    serie_group = group[group['option'].astype(str).str.contains(serie, case=False, na=False)]
                else:
                    serie_group = group
                
                if len(serie_group) == 0:
                    continue
                
                # Effectifs
                total_eleves = len(serie_group)
                
                # Compter les absents
                total_absents = 0
                for col_abs in ['abs_malagasy', 'abs_francais', 'abs_anglais']:
                    if col_abs in serie_group.columns:
                        total_absents += serie_group[col_abs].apply(lambda x: self.parse_bool(x)).sum()
                
                total_presents = total_eleves - total_absents
                
                # Compter les admis
                total_admis = 0
                if 'moyenne_bepc' in serie_group.columns:
                    total_admis = serie_group['moyenne_bepc'].apply(
                        lambda x: x >= 10 if not pd.isna(x) else False
                    ).sum()
                
                total_ajournes = serie_group['moyenne_bepc'].apply(
                    lambda x: 5 <= x < 10 if not pd.isna(x) else False
                ).sum() if 'moyenne_bepc' in serie_group.columns else 0
                
                total_refuses = total_presents - total_admis - total_ajournes
                
                # Taux
                taux_presence = (total_presents / total_eleves * 100) if total_eleves > 0 else 0
                taux_reussite = (total_admis / total_presents * 100) if total_presents > 0 else 0
                taux_admission = (total_admis / total_eleves * 100) if total_eleves > 0 else 0
                
                # Moyenne générale
                moyenne_generale = serie_group['moyenne_bepc'].mean() if 'moyenne_bepc' in serie_group.columns else 0
                
                # Moyennes par matière
                matieres = {
                    'malagasy': 'malagasy',
                    'francais': 'francais',
                    'anglais': 'anglais',
                    'mathematiques': 'math',
                    'physique': 'physique',
                    'science': 'science',
                    'histoire_geo': 'histogeo',
                    'eps': 'eps',
                    'bonus': 'bonus'
                }
                
                moyennes_matieres = {}
                for matiere_nom, colonne in matieres.items():
                    if colonne in serie_group.columns:
                        moyennes_matieres[matiere_nom] = serie_group[colonne].mean()
                    else:
                        moyennes_matieres[matiere_nom] = 0
                
                # Meilleur élève
                meilleure_moyenne = serie_group['moyenne_bepc'].max() if 'moyenne_bepc' in serie_group.columns else 0
                pire_moyenne = serie_group['moyenne_bepc'].min() if 'moyenne_bepc' in serie_group.columns else 0
                
                meilleur_eleve = ''
                if 'cdt_id' in serie_group.columns and 'moyenne_bepc' in serie_group.columns:
                    idx_max = serie_group['moyenne_bepc'].idxmax()
                    if not pd.isna(idx_max):
                        meilleur_eleve = serie_group.loc[idx_max, 'cdt_id'] if not pd.isna(serie_group.loc[idx_max, 'cdt_id']) else ''
                
                # Distribution des mentions
                mentions = {
                    'nb_tres_bien': 0,
                    'nb_bien': 0,
                    'nb_assez_bien': 0,
                    'nb_passable': 0,
                    'nb_non_admis': 0
                }
                
                if 'moyenne_bepc' in serie_group.columns:
                    for moyenne in serie_group['moyenne_bepc']:
                        if pd.isna(moyenne):
                            continue
                        if moyenne >= 16:
                            mentions['nb_tres_bien'] += 1
                        elif moyenne >= 14:
                            mentions['nb_bien'] += 1
                        elif moyenne >= 12:
                            mentions['nb_assez_bien'] += 1
                        elif moyenne >= 10:
                            mentions['nb_passable'] += 1
                        else:
                            mentions['nb_non_admis'] += 1
                
                stats = {
                    'code_etab': str(code_etab),
                    'nom_etablissement': str(nom_lycee),
                    'code_cisco': str(code_cisco),
                    'serie': serie,
                    'total_eleves': int(total_eleves),
                    'total_presents': int(total_presents),
                    'total_admis': int(total_admis),
                    'total_ajournes': int(total_ajournes),
                    'total_refuses': int(total_refuses),
                    'total_absents': int(total_absents),
                    'taux_presence': round(taux_presence, 2),
                    'taux_reussite': round(taux_reussite, 2),
                    'taux_admission': round(taux_admission, 2),
                    'moyenne_generale': round(moyenne_generale, 2),
                    'moyenne_malagasy': round(moyennes_matieres['malagasy'], 2),
                    'moyenne_francais': round(moyennes_matieres['francais'], 2),
                    'moyenne_anglais': round(moyennes_matieres['anglais'], 2),
                    'moyenne_mathematiques': round(moyennes_matieres['mathematiques'], 2),
                    'moyenne_physique': round(moyennes_matieres['physique'], 2),
                    'moyenne_science': round(moyennes_matieres['science'], 2),
                    'moyenne_histoire_geo': round(moyennes_matieres['histoire_geo'], 2),
                    'moyenne_eps': round(moyennes_matieres['eps'], 2),
                    'moyenne_bonus': round(moyennes_matieres['bonus'], 2),
                    'meilleure_moyenne': round(meilleure_moyenne, 2),
                    'pire_moyenne': round(pire_moyenne, 2),
                    'meilleur_eleve': str(meilleur_eleve),
                    **mentions
                }
                
                stats_list.append(stats)
        
        # Ajouter les rangs par série
        for serie in set([s['serie'] for s in stats_list]):
            serie_stats = [s for s in stats_list if s['serie'] == serie]
            serie_stats.sort(key=lambda x: x['moyenne_generale'], reverse=True)
            for i, stat in enumerate(serie_stats):
                stat['rang_cisco'] = i + 1
                stat['rang_region'] = i + 1
        
        return stats_list
    
    def calculate_summary(self, df, statistiques, serie):
        """Calcule le résumé général"""
        total_eleves = len(df)
        
        # Total admis
        total_admis = 0
        if 'moyenne_bepc' in df.columns:
            total_admis = df['moyenne_bepc'].apply(
                lambda x: x >= 10 if not pd.isna(x) else False
            ).sum()
        
        # Moyenne générale
        moyenne_generale = df['moyenne_bepc'].mean() if 'moyenne_bepc' in df.columns else 0
        
        # Taux de réussite
        taux_reussite = (total_admis / total_eleves * 100) if total_eleves > 0 else 0
        
        # Nombre de lycées
        lycees_count = len(set([s['code_etab'] for s in statistiques]))
        
        # Distribution par série
        series_distribution = {}
        for stat in statistiques:
            serie_stat = stat['serie']
            series_distribution[serie_stat] = series_distribution.get(serie_stat, 0) + stat['total_eleves']
        
        # Meilleur lycée par série
        meilleurs_lycees = {}
        for serie_stat in set([s['serie'] for s in statistiques]):
            serie_stats = [s for s in statistiques if s['serie'] == serie_stat]
            if serie_stats:
                meilleur = max(serie_stats, key=lambda x: x['taux_reussite'])
                meilleurs_lycees[serie_stat] = {
                    'lycee': meilleur['nom_etablissement'],
                    'taux': meilleur['taux_reussite'],
                    'moyenne': meilleur['moyenne_generale']
                }
        
        # Moyennes par matière (globales)
        matieres_globales = {}
        matieres_colonnes = {
            'malagasy': 'malagasy',
            'francais': 'francais',
            'anglais': 'anglais',
            'mathematiques': 'math',
            'physique': 'physique',
            'science': 'science',
            'histoire_geo': 'histogeo'
        }
        
        for matiere, colonne in matieres_colonnes.items():
            if colonne in df.columns:
                matieres_globales[matiere] = round(df[colonne].mean(), 2)
        
        return {
            'total_eleves': int(total_eleves),
            'total_admis': int(total_admis),
            'total_ajournes': int(total_eleves - total_admis),
            'moyenne_generale': round(moyenne_generale, 2),
            'taux_reussite': round(taux_reussite, 2),
            'lycees_count': lycees_count,
            'serie_principale': serie,
            'series_distribution': series_distribution,
            'meilleurs_lycees': meilleurs_lycees,
            'matieres_globales': matieres_globales
        }