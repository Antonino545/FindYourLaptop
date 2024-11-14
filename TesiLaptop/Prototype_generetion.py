"""
Analizzatore di Categorie Laptop
-------------------------------

Questo script analizza un dataset di laptop per generare prototipi di categorie
basati sulle caratteristiche più comuni in ogni categoria. Il processo include:
1. Pulizia e preprocessing del testo
2. Calcolo delle frequenze delle parole per categoria
3. Generazione di punteggi di rilevanza
4. Salvataggio dei prototipi in file JSON
"""

import json
import os
import re
import string
from collections import defaultdict
from typing import Dict, Set
import nltk
import pandas as pd
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize
from tqdm import tqdm


# -----------------------------------------------------------------------------
# Configurazione e Costanti
# -----------------------------------------------------------------------------



class Config:
    """Classe contenente tutte le configurazioni e costanti del programma."""

    # Configurazione linguaggio
    LANGUAGE = "english"

    # Categorie di laptop considerate
    LAPTOP_CLASSES = [
        'workstation', 'convertible', 'ultrabook', 'professional',
        'education', 'gaming', 'chromebook', 'apple', 'netbook',
        'everyday computing'
    ]

    # Configurazione punteggi
    MIN_SCORE = 0.6
    MAX_SCORE = 0.9

    # Percorso output
    OUTPUT_PATH = "laptop_genres_prototypes/"

    # Parole da rimuovere
    @staticmethod
    def get_ignore_characters() -> Set[str]:
        """Inizializza e restituisce l'insieme delle stop words."""


        stop_words = set(stopwords.words(Config.LANGUAGE))
        punctuation = set(string.punctuation + "...")

        return stop_words | punctuation | {
            'os', 'gb', 'display', 'mojave', 'leopard', 'lion', 'sierra',
            'catalina', 'el', 'capitan', 'resolution', 'ssd', 'hdd', 'hd',
            'fhd', 'uhd', 'qhd', 'wqhd', 'hybrid', 'no', 'yes', 'pcie',
            'graphic', 'cpu', 'gma', '--', 'see-more'
        }

    # Pattern regex per la pulizia dei titoli
    TITLE_IGNORE_WORD = [
        r'intel|amd|ryzen|nvidia|geforce|mx|rtx|gtx|core|pentium|celeron|atom|xeon|m1',
        r'dual-core|quad-core|hexa-core|octa-core|dec-core|hexadeca-core|octadeca-core|decadeca-core',
        r'\b(8|16|32|64|128|256|512|1|2|4)\s*(gb|giga|tb|tera|terabyte)\b',
        r'\b([0-5](\.\d+)?|5\.5)ghz\b',
        r'\b([0-5](\.\d+)?|5\.5)\b',
        r'ghz|mhz|hz|tb|gb|mb|kb|b|tb/s|gb/s|mb/s|kb/s|b/s',
        r'n\d\d\d\d+',
        r'm\d+',
        r'i[3579]',
        r'\b\d+\s*(g|gb|tb|th|th generation)\b',
        'refurbished', 'acer', 'asus', 'dell', 'hp', 'lenovo', 'toshiba',
        'gen', 'th', 'ti', 'old', 'new',
        r'\b\d+(\.\d+)?-inch\b','duo',r"\d+(\.\d+)?in",'n270','/d+.+/d+',r'(?i)\b\w*win\w*\b',
        r'\d{4}\s?mhz'
    ]

    # Mapping sinonimi
    MAPSYN = {
        'applem1': 'm1',
        'quad': 'quad-core', 'dual': 'dual-core', 'macbook pro': 'macbookpro',
        'aceraspire': 'aspire', 'acerpredator': 'predator', 'acerchromebook': 'chromebook',
        'asusrog': 'rog', 'asuschromebook': 'chromebook', 'asuszenbook': 'zenbook',
    }



def clean_word(word: str) -> str:
    """Pulisce e normalizza una singola parola."""
    word = word.split("'")[1] if "'" in word else word
    return Config.MAPSYN.get(word, word)

'''
TextProcessor è una classe che si occupa di preprocessare e pulire il testo. 
'''
class TextProcessor:
    """Gestisce il preprocessing e la pulizia del testo."""

    def __init__(self):
        self.lemmatizer = WordNetLemmatizer()
        self.ignore_word = Config.get_ignore_characters()

    def lemmatize(self, word: str) -> str:
        """Lemmatizza una parola se non è un numero."""
        return word if word.isdigit() else self.lemmatizer.lemmatize(word)

    def should_keep_word(self, word: str, is_title: bool = False) -> bool:
        """Determina se una parola deve essere mantenuta."""
        if len(word) <= 1 or word in self.ignore_word:
            return False
        if is_title:
            # se é presente nel match di almeno uno dei pattern di TITLE_PATTERNS o e un numero restituisce False
            return not (
                    any(re.match(pattern, word) for pattern in Config.TITLE_IGNORE_WORD)
                    or word.isdigit()
            )
        return True # restituisce True se la parola non é presente in ignore_word o se non e presente nelle ignore word del titolo




class LaptopAnalyzer:
    """Classe principale per l'analisi dei laptop."""

    def __init__(self):
        self.text_processor = TextProcessor()
        self.laptop_dict = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))
        self.columns = [
            'title', 'Hard Drive', 'CPU Model', 'Graphics Coprocessor',
            'Graphics Card Ram Size', 'Brand', 'Series', 'Operating System',
            'Item Weight (kg)', 'Screen Resolution', 'Ram (GB)', 'Length',
            'Width', 'Height', 'GraficDedication', 'Screen Size (inch)'
        ]

    def process_laptop(self, row: pd.Series) -> None:
        """Elabora un singolo record di laptop."""
        category = row['Category'].lower()

        for column in self.columns:
            col_value = str(row[column]) if not pd.isnull(row[column]) else ""
            word_tokens = [w.lower() for w in word_tokenize(col_value)]

            for word in word_tokens:
                word = clean_word(word)
                if self.text_processor.should_keep_word(word, column == 'title'):
                    word = self.text_processor.lemmatize(word)
                    self.laptop_dict[category][column][word] += 1

    def save_results(self) -> None:
        """Salva i risultati dell'analisi in file JSON."""
        os.makedirs(Config.OUTPUT_PATH, exist_ok=True)
        print(f"Numero di parole per categoria e per colonna: {len(self.laptop_dict['workstation']['title'])}")

        for category, attributes in self.laptop_dict.items():
            print(f"Salvataggio prototipo per '{category}'...")
            data_to_write = {}

            # Gestione speciale per il titolo
            title_words = set(attributes.get('title', {}).keys())
            exclusion_words = {
                word for attr, words in attributes.items()
                if attr != 'title' for word in words
            }
            title_words -= exclusion_words
            attributes['title'] = {word: attributes['title'][word] for word in title_words}

            # Calcolo punteggi per ogni attributo
            for attribute, word_freq in attributes.items():
                total_words = sum(word_freq.values())

                # Print total words for the column
                print(f"Totale parole per l'attributo '{attribute}' nella categoria '{category}': {total_words}")

                if total_words > 0:
                    scores = calculate_scores(word_freq, total_words)
                    if scores:
                        # Include total_words in the data_to_write
                        data_to_write[attribute] = {
                            "total_words": total_words,
                            "word_frequencies": scores
                        }

            # Salvataggio file
            file_path = os.path.join(
                Config.OUTPUT_PATH,
                f"{category.capitalize()}.json"
            )
            with open(file_path, "w", encoding="utf-8") as file:
                json.dump({category.capitalize(): data_to_write}, file, indent=2)

    # -----------------------------------------------------------------------------
    # Funzione principale
    # -----------------------------------------------------------------------------

def calculate_scores(word_freq: Dict[str, int], total_words: int) -> Dict[str, str]:
    """Calcola i punteggi per le parole basati sulla frequenza e li formatta come 'count / score'."""
    frequencies = [count / total_words for count in word_freq.values()]
    avg_freq = sum(frequencies) / len(word_freq)

    valid_freqs = [f for f in frequencies if f >= avg_freq]
    if not valid_freqs:
        return {}

    min_freq = min(valid_freqs)
    max_freq = max(valid_freqs)
    range_freq = max_freq - min_freq
    range_score = Config.MAX_SCORE - Config.MIN_SCORE

    scores = {}
    for word, count in word_freq.items():
        freq = count / total_words
        if freq >= avg_freq:
            score = (Config.MIN_SCORE +
                     (range_score * (freq - min_freq) / range_freq)
                     if range_freq > 0 else Config.MAX_SCORE)
            scores[word] = {
                "count": count,
                "score": round(score, 2)
            }

    return scores


def main():
    """Funzione principale del programma."""
    try:

        print("Scarico risorse NLTK...")
        nltk.download('stopwords')
        nltk.download('punkt')
        nltk.download('wordnet')
        print("Risorse scaricate con successo!")
        # Caricamento dati
        print("Caricamento dati...")
        df = pd.read_csv("../Data/laptop.csv")
        print("Dati caricati con successo!")
        print(f"Inizio elaborazione laptop... Totale: {len(df)}")

        # Analisi laptop
        analyzer = LaptopAnalyzer()
        for _, row in tqdm(df.iterrows(), total=len(df), desc="Elaborazione laptop in corso" , unit=" Laptop"):
            analyzer.process_laptop(row)

        # Salvataggio risultati
        print("Salvataggio prototipi delle Classi dei Laptop...")
        analyzer.save_results()
        print(f"Prototipi delle categorie salvati in '{Config.OUTPUT_PATH}'")

    except Exception as e:
        print(f"Si è verificato un errore: {e}")


if __name__ == "__main__":
    main()
