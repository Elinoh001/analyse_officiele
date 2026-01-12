# cepe/services/excel_processor.py
import pandas as pd
import numpy as np
from collections import defaultdict
from datetime import datetime

class CEPEExcelProcessor:
    """Processeur pour analyser les fichiers Excel CEPE réels avec les vraies colonnes"""
    
    def __init__(self, file_path):
        self.file_path = file_path
    
    def process(self):
        """Traite le fichier Excel réel"""
        try:
            # Charger tout le fichier
            xls = pd.ExcelFile(self.file_path)
            print(f"✅ Fichier chargé. Feuilles disponibles : {xls.sheet_names}")

            # Chercher la feuille Note1
            target_sheet = None
            for sheet in xls.sheet_names:
                if 'note1' in sheet.lower():
                    target_sheet = sheet
                    break
            
            if target_sheet is None:
                # Si Note1 n'est pas trouvée, prendre la première feuille qui semble contenir des données
                target_sheet = xls.sheet_names[0]
                print(f"⚠️ Feuille 'Note1' non trouvée, utilisation de : {target_sheet}")

            # Lire la feuille
            df = pd.read_excel(xls, sheet_name=target_sheet)
            print(f"📊 Feuille '{target_sheet}' → {len(df)} lignes, {len(df.columns)} colonnes")
            
            # Afficher les premières colonnes pour debug
            print(f"🔍 Premières colonnes : {list(df.columns[:10])}")
            
            # Traitement des élèves et statistiques
            eleves_data = self._process_eleves_note1(df)
            statistiques_data = self._process_statistiques(eleves_data)
            summary = self._calculate_summary(eleves_data, statistiques_data)

            return {
                'success': True,
                'eleves_data': eleves_data,
                'statistiques_data': statistiques_data,
                'data': {'summary': summary},
                'error': None
            }

        except Exception as e:
            import traceback
            print(f"❌ Erreur de traitement : {str(e)}")
            print(traceback.format_exc())
            return {
                'success': False,
                'eleves_data': [],
                'statistiques_data': [],
                'data': {'summary': {}},
                'error': f"Erreur de traitement : {str(e)}"
            }
    
    def _process_eleves_note1(self, df):
        """Traitement des élèves à partir de la feuille Note1"""
        eleves_data = []
        print(f"🔍 Traitement de {len(df)} lignes d'élèves...")
        
        # D'abord, vérifier et normaliser les noms de colonnes
        # Dans votre fichier, la première ligne semble contenir les noms de colonnes
        # Mais parfois ils peuvent être mélangés avec les données
        
        # Vérifier si la première ligne contient les noms de colonnes
        # Votre fichier montre que la première ligne est l'en-tête
        expected_columns = [
            'Numero', 'cdt_id', 'cisco', 'code_dren', 'option', 'centre_examen',
            'sexe', 'code_etab', 'ecoledorigine', 'Datenaissance', 'Lieudenaissance',
            'pere', 'mere', 'classe', 'adresse', 'code_centred', 'code_centre',
            'N° Salle', 'filtre', 'operation', 'probleme', 'problemeC1',
            'problemeC2', 'problemeC3', 'SVT', 'TFM', 'malagasy', 'malagasyRess',
            'malagasyC1', 'malagasyC2', 'malagasyC3', 'ml_fahazoana_lahatsoratra',
            'ml_fahalalana_akapoboeny', 'ml_fanabeazam_boho', 'ml_fitsipika',
            'ml_tsipelina', 'ml_fanazarana_hanoratra', 'francais', 'francaisRess',
            'francaisC1', 'francaisC2', 'francaisC3', 'fr_comprehension',
            'fr_vocabulaire', 'fr_grammaire', 'fr_orthographe', 'fr_conjugaison',
            'fr_expression_ecrite', 'geographie', 'observation', 'groupe',
            'souscentreecrit', 'Datenaissance_etat', 'nee_vers', 'total',
            'moyenne', 'total_saisie', 'flag', 'cepe', 'sixieme', 'num',
            'ceg_acceuil', 'xmatri', 'jour', 'operateur', 'abs_mlg', 'abs_op',
            'abs_frc', 'abs_pbm', 'abs_svt', 'abs_tfm', 'abs_geo', 'est_hyndicap',
            'hyndicap'
        ]
        
        # Vérifier si les colonnes correspondent
        actual_cols = list(df.columns)
        print(f"📋 Colonnes actuelles ({len(actual_cols)}):")
        for i, col in enumerate(actual_cols[:20]):  # Afficher les 20 premières
            print(f"  {i+1}. {col}")
        
        # Utiliser iloc pour éviter les problèmes d'indexation
        for idx in range(len(df)):
            try:
                row = df.iloc[idx]
                
                # Vérifier si c'est une ligne vide ou d'en-tête
                numero = row.iloc[0] if 0 < len(row) else None  # Colonne A: Numero
                
                # Si pas de numéro, on saute (c'est peut-être l'en-tête ou une ligne vide)
                if pd.isna(numero) or str(numero).strip() == 'Numero':
                    print(f"⚠️ Ligne {idx+1}: En-tête ou vide, sautée")
                    continue
                
                print(f"📋 Traitement ligne {idx+1}: Numero={numero}")
                
                # Préparer le dictionnaire avec toutes les colonnes du modèle
                eleve_data = {
                    # Colonnes de base
                    'numero': str(numero).strip() if not pd.isna(numero) else f"ELEVE_{idx+1:04d}",
                    
                    # Utiliser .iloc pour accéder par position, pas par nom
                    'cdt_id': str(row.iloc[1]).strip() if 1 < len(row) and not pd.isna(row.iloc[1]) else "",  # B
                    'cisco': str(row.iloc[2]).strip() if 2 < len(row) and not pd.isna(row.iloc[2]) else "",  # C
                    'code_dren': str(row.iloc[3]).strip() if 3 < len(row) and not pd.isna(row.iloc[3]) else "",  # D
                    'option': str(row.iloc[4]).strip() if 4 < len(row) and not pd.isna(row.iloc[4]) else "",  # E
                    'centre_examen': str(row.iloc[5]).strip() if 5 < len(row) and not pd.isna(row.iloc[5]) else "",  # F
                    'sexe': self._normalize_sexe(row.iloc[6] if 6 < len(row) else 'G'),  # G
                    'code_etab': str(row.iloc[7]).strip() if 7 < len(row) and not pd.isna(row.iloc[7]) else "INCONNU",  # H
                    'ecole_origine': str(row.iloc[8]).strip() if 8 < len(row) and not pd.isna(row.iloc[8]) else "École inconnue",  # I
                    'date_naissance': self._parse_date(row.iloc[9] if 9 < len(row) else None),  # J
                    'lieu_naissance': str(row.iloc[10]).strip() if 10 < len(row) and not pd.isna(row.iloc[10]) else "",  # K
                    'pere': str(row.iloc[11]).strip() if 11 < len(row) and not pd.isna(row.iloc[11]) else "",  # L
                    'mere': str(row.iloc[12]).strip() if 12 < len(row) and not pd.isna(row.iloc[12]) else "",  # M
                    'classe': str(row.iloc[13]).strip() if 13 < len(row) and not pd.isna(row.iloc[13]) else "CM2",  # N
                    'adresse': str(row.iloc[14]).strip() if 14 < len(row) and not pd.isna(row.iloc[14]) else "",  # O
                    'code_centred': str(row.iloc[15]).strip() if 15 < len(row) and not pd.isna(row.iloc[15]) else "",  # P
                    'code_centre': str(row.iloc[16]).strip() if 16 < len(row) and not pd.isna(row.iloc[16]) else "",  # Q
                    'numero_salle': str(row.iloc[17]).strip() if 17 < len(row) and not pd.isna(row.iloc[17]) else "",  # R
                    'filtre': str(row.iloc[18]).strip() if 18 < len(row) and not pd.isna(row.iloc[18]) else "",  # S
                    'operation': str(row.iloc[19]).strip() if 19 < len(row) and not pd.isna(row.iloc[19]) else "",  # T
                    'probleme': str(row.iloc[20]).strip() if 20 < len(row) and not pd.isna(row.iloc[20]) else "",  # U
                    'problemeC1': self._safe_float(row.iloc[21] if 21 < len(row) else None),  # V
                    'problemeC2': self._safe_float(row.iloc[22] if 22 < len(row) else None),  # W
                    'problemeC3': self._safe_float(row.iloc[23] if 23 < len(row) else None),  # X
                    'SVT': self._safe_float(row.iloc[24] if 24 < len(row) else None),  # Y
                    'TFM': self._safe_float(row.iloc[25] if 25 < len(row) else None),  # Z
                    'malagasy': self._safe_float(row.iloc[26] if 26 < len(row) else None),  # AA
                    'malagasyRess': self._safe_float(row.iloc[27] if 27 < len(row) else None),  # AB
                    'malagasyC1': self._safe_float(row.iloc[28] if 28 < len(row) else None),  # AC
                    'malagasyC2': self._safe_float(row.iloc[29] if 29 < len(row) else None),  # AD
                    'malagasyC3': self._safe_float(row.iloc[30] if 30 < len(row) else None),  # AE
                    'ml_fahazoana_lahatsoratra': self._safe_float(row.iloc[31] if 31 < len(row) else None),  # AF
                    'ml_fahalalana_akapoboeny': self._safe_float(row.iloc[32] if 32 < len(row) else None),  # AG
                    'ml_fanabeazam_boho': self._safe_float(row.iloc[33] if 33 < len(row) else None),  # AH
                    'ml_fitsipika': self._safe_float(row.iloc[34] if 34 < len(row) else None),  # AI
                    'ml_tsipelina': self._safe_float(row.iloc[35] if 35 < len(row) else None),  # AJ
                    'ml_fanazarana_hanoratra': self._safe_float(row.iloc[36] if 36 < len(row) else None),  # AK
                    'francais': self._safe_float(row.iloc[37] if 37 < len(row) else None),  # AL
                    'francaisRess': self._safe_float(row.iloc[38] if 38 < len(row) else None),  # AM
                    'francaisC1': self._safe_float(row.iloc[39] if 39 < len(row) else None),  # AN
                    'francaisC2': self._safe_float(row.iloc[40] if 40 < len(row) else None),  # AO
                    'francaisC3': self._safe_float(row.iloc[41] if 41 < len(row) else None),  # AP
                    'fr_comprehension': self._safe_float(row.iloc[42] if 42 < len(row) else None),  # AQ
                    'fr_vocabulaire': self._safe_float(row.iloc[43] if 43 < len(row) else None),  # AR
                    'fr_grammaire': self._safe_float(row.iloc[44] if 44 < len(row) else None),  # AS
                    'fr_orthographe': self._safe_float(row.iloc[45] if 45 < len(row) else None),  # AT
                    'fr_conjugaison': self._safe_float(row.iloc[46] if 46 < len(row) else None),  # AU
                    'fr_expression_ecrite': self._safe_float(row.iloc[47] if 47 < len(row) else None),  # AV
                    'geographie': self._safe_float(row.iloc[48] if 48 < len(row) else None),  # AW
                    'observation': str(row.iloc[49]).strip() if 49 < len(row) and not pd.isna(row.iloc[49]) else "",  # AX
                    'groupe': str(row.iloc[50]).strip() if 50 < len(row) and not pd.isna(row.iloc[50]) else "",  # AY
                    'sous_centre_ecrit': str(row.iloc[51]).strip() if 51 < len(row) and not pd.isna(row.iloc[51]) else "",  # AZ
                    'date_naissance_etat': str(row.iloc[52]).strip() if 52 < len(row) and not pd.isna(row.iloc[52]) else "",  # BA
                    'nee_vers': self._parse_bool(row.iloc[53] if 53 < len(row) else False),  # BB
                    'total': self._safe_float(row.iloc[54] if 54 < len(row) else 0),  # BC
                    'moyenne': self._safe_float(row.iloc[55] if 55 < len(row) else 0),  # BD
                    'total_saisie': self._safe_float(row.iloc[56] if 56 < len(row) else 0),  # BE
                    'flag': str(row.iloc[57]).strip() if 57 < len(row) and not pd.isna(row.iloc[57]) else "",  # BF
                    'cepe': str(row.iloc[58]).strip() if 58 < len(row) and not pd.isna(row.iloc[58]) else "",  # BG
                    'sixieme': str(row.iloc[59]).strip() if 59 < len(row) and not pd.isna(row.iloc[59]) else "",  # BH
                    'num': self._safe_int(row.iloc[60] if 60 < len(row) else None),  # BI
                    'ceg_acceuil': str(row.iloc[61]).strip() if 61 < len(row) and not pd.isna(row.iloc[61]) else "",  # BJ
                    'xmatri': str(row.iloc[62]).strip() if 62 < len(row) and not pd.isna(row.iloc[62]) else "",  # BK
                    'jour': str(row.iloc[63]).strip() if 63 < len(row) and not pd.isna(row.iloc[63]) else "",  # BL
                    'operateur': str(row.iloc[64]).strip() if 64 < len(row) and not pd.isna(row.iloc[64]) else "",  # BM
                    'abs_mlg': self._parse_bool(row.iloc[65] if 65 < len(row) else False),  # BN
                    'abs_op': self._parse_bool(row.iloc[66] if 66 < len(row) else False),  # BO
                    'abs_frc': self._parse_bool(row.iloc[67] if 67 < len(row) else False),  # BP
                    'abs_pbm': self._parse_bool(row.iloc[68] if 68 < len(row) else False),  # BQ
                    'abs_svt': self._parse_bool(row.iloc[69] if 69 < len(row) else False),  # BR
                    'abs_tfm': self._parse_bool(row.iloc[70] if 70 < len(row) else False),  # BS
                    'abs_geo': self._parse_bool(row.iloc[71] if 71 < len(row) else False),  # BT
                    'est_handicap': self._parse_bool(row.iloc[72] if 72 < len(row) else False),  # BU
                    'handicap': str(row.iloc[73]).strip() if 73 < len(row) and not pd.isna(row.iloc[73]) else "",  # BV
                    
                    # Champs calculés
                    'nom': f"Élève {idx+1}",
                    'prenom': "",
                    'decision': self._calculer_decision_from_cepe(str(row.iloc[58]).strip() if 58 < len(row) else ""),
                    'mention': self._calculer_mention_from_cepe(str(row.iloc[58]).strip() if 58 < len(row) else ""),
                    'rang_ecole': idx + 1,
                    'rang_cisco': 0,
                }
                
                # Détection du nom à partir du cdt_id si possible
                if eleve_data['cdt_id'] and '_' in eleve_data['cdt_id']:
                    # Format: T10/02_00001
                    eleve_data['nom'] = f"Élève {eleve_data['cdt_id'].split('_')[-1]}"
                
                # Calculer la décision si cepe est vide
                if not eleve_data['cepe'] and eleve_data['moyenne'] is not None:
                    eleve_data['decision'] = self._calculer_decision(eleve_data['moyenne'])
                
                eleves_data.append(eleve_data)
                
                if idx < 3:  # Afficher les 3 premiers pour debug
                    print(f"📋 Élève {idx+1}: {eleve_data['numero']} - {eleve_data['ecole_origine'][:30]}... - Moy: {eleve_data['moyenne']}")
                    
            except Exception as e:
                print(f"⚠️ Erreur ligne {idx + 2} : {str(e)}")
                continue
        
        print(f"✅ {len(eleves_data)} élèves traités avec succès")
        return eleves_data
    
    def _process_statistiques(self, eleves_data):
        """Calcul des statistiques par école"""
        if not eleves_data:
            print("⚠️ Aucun élève à analyser")
            return []
        
        print(f"📈 Calcul des statistiques pour {len(eleves_data)} élèves...")
        
        # Regrouper par école
        ecoles = defaultdict(list)
        for eleve in eleves_data:
            code_etab = eleve.get('code_etab', 'INCONNU')
            ecoles[code_etab].append(eleve)
        
        statistiques = []
        
        for code_etab, eleves in ecoles.items():
            try:
                if not eleves:
                    continue
                
                # Extraire les moyennes
                moyennes = []
                for e in eleves:
                    if e.get('moyenne') is not None:
                        moyennes.append(float(e['moyenne']))
                
                if not moyennes:
                    continue
                
                # Statistiques de base
                total_eleves = len(eleves)
                total_admis = sum(1 for e in eleves if e.get('decision') == 'admis' or e.get('cepe') == 'A')
                total_ajournes = sum(1 for e in eleves if e.get('decision') == 'ajourne')
                total_refuses = total_eleves - total_admis - total_ajournes
                
                # Calculer les présents/absents
                total_presents = sum(1 for e in eleves if not any([
                    e.get('abs_mlg'), e.get('abs_frc'), e.get('abs_pbm'),
                    e.get('abs_svt'), e.get('abs_tfm'), e.get('abs_geo')
                ]))
                total_absents = total_eleves - total_presents
                
                # Taux
                taux_reussite = round((total_admis / total_eleves) * 100, 2) if total_eleves > 0 else 0
                moyenne_generale = round(sum(moyennes) / len(moyennes), 2)
                
                # Meilleur élève
                meilleur_eleve = max(eleves, key=lambda e: e.get('moyenne', 0) or 0)
                meilleure_moyenne = max(moyennes)
                
                # Calculer les moyennes par matière
                matieres = ['malagasy', 'francais', 'SVT', 'TFM', 'geographie']
                moyennes_matieres = {}
                
                for matiere in matieres:
                    notes = []
                    for e in eleves:
                        note = e.get(matiere)
                        if note is not None:
                            notes.append(float(note))
                    
                    if notes:
                        moyennes_matieres[f'moyenne_{matiere}'] = round(sum(notes) / len(notes), 2)
                    else:
                        moyennes_matieres[f'moyenne_{matiere}'] = 0.0
                
                # Compter les mentions
                mentions_count = {
                    'nb_tres_bien': 0,
                    'nb_bien': 0,
                    'nb_assez_bien': 0,
                    'nb_passable': 0,
                    'nb_non_admis': total_eleves - total_admis
                }
                
                for e in eleves:
                    mention = e.get('mention', '').lower()
                    if 'très bien' in mention or 'tres bien' in mention:
                        mentions_count['nb_tres_bien'] += 1
                    elif 'bien' in mention and 'assez' not in mention:
                        mentions_count['nb_bien'] += 1
                    elif 'assez bien' in mention:
                        mentions_count['nb_assez_bien'] += 1
                    elif 'passable' in mention:
                        mentions_count['nb_passable'] += 1
                
                statistique = {
                    'code_etab': code_etab,
                    'nom_etablissement': eleves[0].get('ecole_origine', 'École inconnue'),
                    'cisco': eleves[0].get('cisco', ''),
                    'code_dren': eleves[0].get('code_dren', ''),
                    
                    'total_eleves': total_eleves,
                    'total_presents': total_presents,
                    'total_admis': total_admis,
                    'total_ajournes': total_ajournes,
                    'total_refuses': total_refuses,
                    'total_absents': total_absents,
                    
                    'taux_presence': round((total_presents / total_eleves) * 100, 2) if total_eleves > 0 else 0,
                    'taux_reussite': taux_reussite,
                    'taux_admission': taux_reussite,  # Même que taux de réussite
                    
                    'moyenne_generale': moyenne_generale,
                    **moyennes_matieres,
                    
                    'meilleure_moyenne': meilleure_moyenne,
                    'pire_moyenne': min(moyennes) if moyennes else 0,
                    'meilleur_eleve': f"{meilleur_eleve.get('nom', '')} {meilleur_eleve.get('prenom', '')}".strip() or "Inconnu",
                    
                    **mentions_count,
                    
                    'rang_cisco': 0,
                    'rang_dren': 0,
                }
                
                statistiques.append(statistique)
                
            except Exception as e:
                print(f"⚠️ Erreur statistiques école {code_etab} : {str(e)}")
                continue
        
        print(f"✅ {len(statistiques)} établissements analysés")
        return statistiques
    
    def _calculate_summary(self, eleves_data, statistiques_data):
        """Calcul du résumé global"""
        if not eleves_data:
            return {
                'total_eleves': 0,
                'total_admis': 0,
                'total_ajournes': 0,
                'total_refuses': 0,
                'total_absents': 0,
                'taux_reussite': 0,
                'moyenne_generale': 0
            }
        
        total_eleves = len(eleves_data)
        total_admis = sum(1 for e in eleves_data if e.get('decision') == 'admis' or e.get('cepe') == 'A')
        total_ajournes = sum(1 for e in eleves_data if e.get('decision') == 'ajourne')
        total_refuses = total_eleves - total_admis - total_ajournes
        
        # Calculer la moyenne générale
        moyennes = []
        for e in eleves_data:
            moy = e.get('moyenne')
            if moy is not None:
                try:
                    moyennes.append(float(moy))
                except:
                    pass
        
        moyenne_generale = round(sum(moyennes) / len(moyennes), 2) if moyennes else 0
        taux_reussite = round((total_admis / total_eleves) * 100, 2) if total_eleves > 0 else 0
        
        # Calculer les absents
        total_absents = sum(1 for e in eleves_data if any([
            e.get('abs_mlg'), e.get('abs_frc'), e.get('abs_pbm'),
            e.get('abs_svt'), e.get('abs_tfm'), e.get('abs_geo')
        ]))
        
        return {
            'total_eleves': total_eleves,
            'total_admis': total_admis,
            'total_ajournes': total_ajournes,
            'total_refuses': total_refuses,
            'total_absents': total_absents,
            'taux_reussite': taux_reussite,
            'moyenne_generale': moyenne_generale
        }
    
    # Méthodes utilitaires
    def _safe_float(self, value, default=None):
        """Convertit en float en toute sécurité"""
        try:
            if pd.isna(value) or value == '' or value is None:
                return default
            return float(value)
        except:
            return default
    
    def _safe_int(self, value):
        """Convertit en int en toute sécurité"""
        try:
            if pd.isna(value) or value == '' or value is None:
                return None
            return int(float(value))
        except:
            return None
    
    def _parse_date(self, value):
        """Parse une date"""
        try:
            if pd.isna(value) or value == '' or value is None:
                return datetime.now().date()
            # Essayer différents formats de date
            if isinstance(value, datetime):
                return value.date()
            elif isinstance(value, str):
                # Formats possibles: DD/MM/YYYY, YYYY-MM-DD, etc.
                for fmt in ['%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y']:
                    try:
                        return datetime.strptime(value, fmt).date()
                    except:
                        continue
            return datetime.now().date()
        except:
            return datetime.now().date()
    
    def _parse_bool(self, value):
        """Parse un booléen"""
        if pd.isna(value):
            return False
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            value = value.lower().strip()
            return value in ['true', 'vrai', '1', 'yes', 'oui', 'o']
        if isinstance(value, (int, float)):
            return bool(value)
        return False
    
    def _normalize_sexe(self, sexe):
        """Normalise le sexe"""
        if pd.isna(sexe) or sexe is None:
            return 'G'  # Garçon par défaut
        
        s = str(sexe).upper().strip()
        if s.startswith('F') or s == 'FEMME' or s == 'FILLE':
            return 'F'
        return 'G'
    
    def _calculer_decision(self, moyenne):
        """Calcule la décision en fonction de la moyenne"""
        if moyenne is None:
            return 'refuse'
        if moyenne >= 10:
            return 'admis'
        elif moyenne >= 5:
            return 'ajourne'
        return 'refuse'
    
    def _calculer_decision_from_cepe(self, cepe_value):
        """Calcule la décision à partir de la colonne cepe"""
        if not cepe_value:
            return 'refuse'
        cepe_str = str(cepe_value).upper().strip()
        if cepe_str == 'A':
            return 'admis'
        elif cepe_str == 'NA':
            return 'refuse'
        return 'ajourne'
    
    def _calculer_mention(self, moyenne):
        """Calcule la mention en fonction de la moyenne"""
        if moyenne is None or moyenne < 10:
            return ''
        if moyenne >= 16:
            return 'Très Bien'
        elif moyenne >= 14:
            return 'Bien'
        elif moyenne >= 12:
            return 'Assez Bien'
        return 'Passable'
    
    def _calculer_mention_from_cepe(self, cepe_value):
        """Calcule la mention à partir de la colonne cepe"""
        if not cepe_value or cepe_value == 'NA':
            return ''
        return 'Admis' 