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
from typing import Dict, Set, Any

import nltk
import pandas as pd
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize
from tqdm import tqdm


# -----------------------------------------------------------------------------
# Configurazione e Costanti
# -----------------------------------------------------------------------------


class Conf:
    """Contains all the configurations and constants for the program."""

    # Language configuration
    LANGUAGE = "english"

    # Considered laptop categories
    LAPTOP_CLASSES = [
        'workstation', 'convertible', 'ultrabook', 'professional',
        'education', 'gaming', 'chromebook', 'apple', 'netbook',
        'everyday computing'
    ]

    # Score configuration
    MIN_SCORE = 0.6
    MAX_SCORE = 0.9

    # Output path
    OUTPUT_PATH = "Laptop_category_prototypes/"

    @staticmethod
    def get_ignore_characters() -> Set[str]:
        """Initializes and returns the set of stop words."""
        stop_words = set(stopwords.words(Conf.LANGUAGE))
        punctuation = set(string.punctuation + "...")
        return stop_words | punctuation | {
            'os', 'gb', 'display', 'mojave', 'leopard', 'lion', 'sierra',
            'catalina', 'el', 'capitan', 'resolution', 'ssd', 'hdd', 'hd',
            'fhd', 'uhd', 'qhd', 'wqhd', 'hybrid', 'no', 'yes', 'pcie',
            'graphic', 'cpu', 'gma', '--', 'see-more'
        }

    # Regex patterns for title cleaning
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

    # Synonym mapping
    MAPSYN = {
        'applem1': 'm1',
        'quad': 'quad-core', 'dual': 'dual-core', 'macbook pro': 'macbookpro',
        'aceraspire': 'aspire', 'acerpredator': 'predator', 'acerchromebook': 'chromebook',
        'asusrog': 'rog', 'asuschromebook': 'chromebook', 'asuszenbook': 'zenbook',

    }



def clean_word(word: str) -> str:
    """Pulisce e normalizza una singola parola."""
    word = word.split("'")[1] if "'" in word else word
    return Conf.MAPSYN.get(word, word)

'''
TextProcessor è una classe che si occupa di preprocessare e pulire il testo. 
'''
class TextCleaner:
    """Handles text preprocessing and cleaning."""

    def __init__(self):
        self.lemmatizer = WordNetLemmatizer()
        self.ignore_word = Conf.get_ignore_characters()

    def lemmatize(self, word: str) -> str:
        """Lemmatizes a word if it is not a number. Because the lemmatizer does not work with numbers."""
        return word if word.isdigit() else self.lemmatizer.lemmatize(word)

    def should_keep_word(self, word: str, is_title: bool = False) -> bool:
        """Determines if a word should be kept."""
        if len(word) <= 1 or word in self.ignore_word:
            return False
        if is_title:  # if the word is the title column of the dataset
            return not (
                    any(re.match(pattern, word) for pattern in Conf.TITLE_IGNORE_WORD)
                or word.isdigit()
            )
        return True



class LaptopCategoryAnalyzer:
    """Main class for analyzing laptop categories."""

    def __init__(self):
        self.text_cleaner = TextCleaner()
        self.laptop_dict = defaultdict(
            lambda: defaultdict(lambda: defaultdict(int)))  # create a dictionary with default values
        self.columns = [
            'title', 'Hard Drive', 'CPU Model', 'Graphics Coprocessor',
            'Graphics Card Ram Size', 'Brand', 'Series', 'Operating System',
            'Item Weight (kg)', 'Screen Resolution', 'Ram (GB)', 'Length',
            'Width', 'Height', 'GraficDedication', 'Screen Size (inch)'
        ]

    def process_laptop(self, row: pd.Series) -> None:
        """Processes a single laptop record."""
        category = row['Category'].lower()  #Take the category of each laptop

        for column in self.columns:
            col_value = str(row[column]) if not pd.isnull(row[column]) else ""
            word_tokens = [w.lower() for w in word_tokenize(col_value)]

            for word in word_tokens:
                word = clean_word(word)
                if self.text_cleaner.should_keep_word(word, column == 'title'):
                    word = self.text_cleaner.lemmatize(word)
                    self.laptop_dict[category][column][word] += 1  #Count the frequency of each word in each category

    def save_results(self) -> None:
        """Saves the analysis results to JSON files."""
        os.makedirs(Conf.OUTPUT_PATH, exist_ok=True)

        for category, attributes in self.laptop_dict.items():
            data_to_write = {}

            title_words = set(attributes.get('title', {}).keys())
            exclusion_words = {
                word for attr, words in attributes.items()
                if attr != 'title' for word in words
            }
            title_words -= exclusion_words
            attributes['title'] = {word: attributes['title'][word] for word in title_words}

            for attribute, word_freq in attributes.items():
                total_words = sum(word_freq.values())

                if total_words > 0:
                    scores = calculate_scores(word_freq, total_words)
                    if scores:
                        # Add a newline after each score to separate it
                        data_to_write[attribute] = scores

            file_path = os.path.join(
                Conf.OUTPUT_PATH,
                f"{category.capitalize()}.json"
            )
            with open(file_path, "w", encoding="utf-8") as file:
                json.dump({category.capitalize(): data_to_write}, file, indent=2)


def calculate_scores(word_freq: Dict[str, int], total_words: int) -> dict[Any, Any] | dict[str, dict[str, int | float]]:
    """Calcola i punteggi per le parole basati sulla frequenza e li formatta come 'count / score'."""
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
        freq = count / total_words
        if freq >= avg_freq:
            score = (Conf.MIN_SCORE +
                     (range_score * (freq - min_freq) / range_freq)
                     if range_freq > 0 else Conf.MAX_SCORE)
            scores[word] = round(score, 2)

    return scores


def main():
    """Main function of the program."""
    try:
        print("Downloading NLTK resources...")
        nltk.download('stopwords')
        nltk.download('punkt')
        nltk.download('wordnet')
        print("Resources downloaded successfully!")
        print("Loading Laptop data...")
        df = pd.read_csv("../Data/laptop.csv")
        print("Data loaded or Updated successfully!")
        print(f"Starting processing... Total: {len(df)} Laptops")

        analyzer = LaptopCategoryAnalyzer()
        for _, row in tqdm(df.iterrows(), total=len(df), desc="Processing laptops", unit=" Laptop"):
            analyzer.process_laptop(row)

        print("Saving laptop category prototypes...")
        analyzer.save_results()
        print(f"Category prototypes saved in '{Conf.OUTPUT_PATH}'")

    except Exception as e:
        print(f"An error occurred: {e}")


if __name__ == "__main__":
    main()