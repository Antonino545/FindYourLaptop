import json
import os
import re
from collections import defaultdict
from typing import Dict, Set

import pandas as pd


# ===========================
# Configurazioni e Costanti
# ===========================
class Conf:
    LANGUAGE = "english"
    LAPTOP_CLASSES = [
        'workstation', 'convertible', 'ultrabook', 'professional',
        'education', 'gaming', 'chromebook', 'Apple', 'netbook',
        'entrylevel'
    ]
    MIN_SCORE = 0.6
    MAX_SCORE = 0.9
    OUTPUT_PATH = "../../Data/Prototypes/"

    @staticmethod
    def get_ignore_characters() -> Set[str]:
        """Restituisce l'insieme dei caratteri e parole da ignorare."""
        return {
            'os', 'gb', 'display', 'mojave', 'leopard', 'lion', 'sierra',
            'catalina', 'el', 'capitan', 'resolution', 'ssd', 'hdd', 'hd',
            'fhd', 'uhd', 'qhd', 'wqhd', 'hybrid', 'no', 'yes', 'pcie',
            'graphic', 'cpu', 'gma', '--', 'see-more', 'unknown', 'no-information',
            'unknown-gpu', 'mobilecpu', 'intelmobilecpu', '8032'
        }


# ===========================
# Funzioni di Utilità
# ===========================
def clean_word(word: str) -> str:
    """
    Pulisce e normalizza una parola:
      - Se contiene un apostrofo, ne estrae la parte successiva.
      - Converte in minuscolo.
      - Per parole che rappresentano CPU (es. r7, i7, celeron, pentium, ryzen),
        restituisce il match.
    """
    if "'" in word:
        word = word.split("'")[1]
    word = word.lower()

    # Pattern per identificare termini specifici di CPU
    match = re.match(r'\b(r\d|i\d|celeron|pentium|ryzen)\b', word)
    if match:
        return match.group(0)
    match = re.match(r'\b(amd-athlon-gold|intel-pentium-silver|amd-athlon-silver)\b', word)
    if match:
        return match.group(0)
    return word


def calculate_scores(word_freq: Dict[str, int], total_words: int) -> Dict[str, float]:
    """
    Calcola i punteggi normalizzati per ogni parola in base alla loro frequenza.
    - Filtra le parole con frequenza inferiore alla media.
    - Applica la normalizzazione min-max per mappare i valori nel range [MIN_SCORE, MAX_SCORE].
    """
    frequencies = [count / total_words for count in word_freq.values()]
    avg_freq = sum(frequencies) / len(word_freq)
    valid_freqs = [f for f in frequencies if f >= avg_freq]
    if not valid_freqs:
        return {}

    min_freq = min(valid_freqs)
    max_freq = max(valid_freqs)
    range_freq = max_freq - min_freq
    range_score = Conf.MAX_SCORE - Conf.MIN_SCORE

    scores = {}
    for word, count in word_freq.items():
        # Se c'è solo una parola, restituisce un punteggio 1.0
        if len(word_freq) == 1:
            return {word: 1.0}
        freq = count / total_words
        if freq >= avg_freq:
            score = (Conf.MIN_SCORE +
                     (range_score * (freq - min_freq) / range_freq)
                     if range_freq > 0 else Conf.MAX_SCORE)
            scores[word] = round(score, 2)
    return scores


# ===========================
# Classe per la Pulizia del Testo
# ===========================
class TextCleaner:
    def __init__(self):
        self.ignore_words = Conf.get_ignore_characters()

    def should_keep_word(self, word: str) -> bool:
        """Restituisce True se la parola non è tra quelle da ignorare."""
        return word not in self.ignore_words


# ===========================
# Classe per l'Analisi delle Categorie dei Laptop
# ===========================
class LaptopCategoryAnalyzer:
    def __init__(self):
        self.text_cleaner = TextCleaner()
        # Struttura dati: categoria -> attributo -> parola -> frequenza
        self.laptop_dict = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))
        self.columns = [
            'DiskCapacity', 'CPU', 'GPU', 'OS', 'ItemWeight', 'Resolution',
            'RAM', 'Length', 'Width', 'Height', 'DedicatedGPU', 'ScreenSize',
            'Touchscreen', 'Convertable'
        ]

    def process_laptop(self, row: pd.Series) -> None:
        """Processa una singola riga del dataset, aggiornando le frequenze per ogni attributo."""
        category = row['Category'].lower()
        for column in self.columns:
            col_value = str(row[column]) if not pd.isnull(row[column]) else ""
            for word in col_value.split():
                word = clean_word(word)
                if self.text_cleaner.should_keep_word(word):
                    # Normalizza tutte le varianti di 'windows'
                    if word.startswith('windows'):
                        word = 'windows'
                    # Gestione speciale per '0.0'
                    if word == '0.0':
                        self.laptop_dict[category][column][word] += 0
                    else:
                        self.laptop_dict[category][column][word] += 1

    def add_negative_scores(self, category: str, attribute: str, scores: dict) -> None:
        """
        Aggiunge punteggi negativi per determinati attributi e categorie.
        Ad esempio, per 'CPU' e 'RAM' in categorie come 'gaming' e 'workstation'.
        """
        if attribute == 'CPU' and category in ['gaming', 'workstation']:
            scores.update({
                '-i3': 1, '-r3': 1, '-pentium': 1, '-celeron': 1,
                '-amd-a': 1, '-athlon': 1, '-intel-core-m': 1, '-atom': 1,
                '-mediatek': 1, '-a4': 1, '-a6': 1, '-a8': 1, '-a9': 1,
                '-a10': 1, '-a12': 1, '-intel-core-2-duo': 1
            })
        if attribute == 'CPU' and category in ['entrylevel']:
            scores.update({
                '-i7': 1, '-r7': 1, '-i9': 1, '-r9': 1, '-xeon': 1, '-amd-epyc': 1, '-amd-ryzen-threadripper': 1,
            })
        if attribute == 'RAM' and category in ['gaming', 'workstation']:
            for i in range(1, 8):
                scores[f'-{i}'] = 1
        if attribute == 'ItemWeight' and category in ['ultrabook']:
            scores.update({
                '-Heavy': 1, '-Very-Heavy': 1,
            })

    def save_results(self) -> None:
        """
        Calcola i punteggi per ogni attributo e salva i risultati in file JSON,
        uno per ogni categoria.
        """
        os.makedirs(Conf.OUTPUT_PATH, exist_ok=True)
        for category, attributes in self.laptop_dict.items():
            data_to_write = {}
            for attribute, word_freq in attributes.items():
                total_words = sum(word_freq.values())
                if total_words > 0:
                    scores = calculate_scores(word_freq, total_words)
                    if scores:
                        self.add_negative_scores(category, attribute, scores)
                        data_to_write[attribute] = scores
            file_path = os.path.join(Conf.OUTPUT_PATH, f"{category.capitalize()}.json")
            with open(file_path, "w", encoding="utf-8") as file:
                json.dump({category.capitalize(): data_to_write}, file, indent=2)


# ===========================
# Funzione Principale
# ===========================
def create_prototype():
    """Carica i dati, processa ogni laptop e salva i prototipi per categoria."""
    try:
        print("Caricamento dati dei laptop...")
        filepath = os.path.abspath("../../Data/LaptopDataCleanedCategory.parquet")
        df = pd.read_parquet(filepath)
        print("Dati caricati con successo!")
        print(f"Elaborazione in corso... Totale laptop: {len(df)}")

        analyzer = LaptopCategoryAnalyzer()
        for _, row in df.iterrows():
            analyzer.process_laptop(row)

        print("Salvataggio dei prototipi delle categorie...")
        analyzer.save_results()
        print(f"Prototipi salvati in '{Conf.OUTPUT_PATH}'")
    except Exception as e:
        print(f"Si è verificato un errore: {e}")


if __name__ == "__main__":
    create_prototype()
