import json
import os
import string
from collections import defaultdict
from typing import Dict, Set

import nltk
import pandas as pd
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize
from tqdm import tqdm


class Conf:
    """Contains all the configurations and constants for the program."""

    LANGUAGE = "english"
    LAPTOP_CLASSES = [
        'workstation', 'convertible', 'ultrabook', 'professional',
        'education', 'gaming', 'chromebook', 'Apple', 'netbook',
        'Notebook'
    ]
    MIN_SCORE = 0.6
    MAX_SCORE = 0.9
    YEAR_THRESHOLD = 2019
    OUTPUT_PATH = "../../Data/Prototypes/"

    @staticmethod
    def get_ignore_characters() -> Set[str]:
        """Initializes and returns the set of stop words and punctuation.

        Returns:
            Set[str]: A set of characters and words to ignore.
        """
        stop_words = set(stopwords.words(Conf.LANGUAGE))
        punctuation = set(string.punctuation + "...")
        return stop_words | punctuation | {
            'os', 'gb', 'display', 'mojave', 'leopard', 'lion', 'sierra',
            'catalina', 'el', 'capitan', 'resolution', 'ssd', 'hdd', 'hd',
            'fhd', 'uhd', 'qhd', 'wqhd', 'hybrid', 'no', 'yes', 'pcie',
            'graphic', 'cpu', 'gma', '--', 'see-more', 'unknown', 'no-information', 'unknown-gpu', 'mobilecpu'
            , 'intelmobilecpu', '8032'
        }


import re


def clean_word(word: str) -> str:
    """Cleans and normalizes a single word.

    Args:
        word (str): The word to clean.

    Returns:
        str: The cleaned word.
    """
    word = word.split("'")[1] if "'" in word else word
    word = word.lower()

    # Espressione regolare per riconoscere CPU come "r7-5700u", "i7-1165g7" e restituire solo "r7" o "i7"
    match = re.match(r'\b(r\d|i\d|celeron|pentium|ryzen)\b', word)
    return match.group(0) if match else word


class TextCleaner:
    """Handles text preprocessing and cleaning."""

    def __init__(self):
        """Initializes the TextCleaner with a lemmatizer and ignore words."""
        self.lemmatizer = WordNetLemmatizer()
        self.ignore_word = Conf.get_ignore_characters()

    def lemmatize(self, word: str) -> str:
        """Lemmatizes a word if it is not a number.

        Args:
            word (str): The word to lemmatize.

        Returns:
            str: The lemmatized word.
        """
        return word if word.isdigit() else self.lemmatizer.lemmatize(word)

    def should_keep_word(self, word: str) -> bool:
        """Determines if a word should be kept.

        Args:
            word (str): The word to check.

        Returns:
            bool: True if the word should be kept, False otherwise.
        """
        if word in self.ignore_word:
            return False
        return True


class LaptopCategoryAnalyzer:
    """Main class for analyzing laptop categories."""

    def __init__(self):
        """Initializes the analyzer with a text cleaner and a default dictionary."""
        self.text_cleaner = TextCleaner()
        self.laptop_dict = defaultdict(
            lambda: defaultdict(lambda: defaultdict(int))
        )
        self.columns = [
            'DiskCapacity', 'CPU', 'GPU', 'OS',
            'ItemWeight', 'Resolution', 'RAM', 'Length', 'Width', 'Height', 'DedicatedGPU', 'ScreenSize', 'Touchscreen',
            'Convertable'
        ]

    def process_laptop(self, row: pd.Series) -> None:
        """Processes a single laptop record.

        Args:
            row (pd.Series): A row from the dataset representing a laptop.
        """
        category = row['Category'].lower()
        year = row['Year']
        for column in self.columns:
            col_value = str(row[column]) if not pd.isnull(row[column]) else ""
            word_tokens = [w.lower() for w in word_tokenize(col_value)]

            for word in word_tokens:
                word = clean_word(word)
                if self.text_cleaner.should_keep_word(word):
                    word = self.text_cleaner.lemmatize(word)
                    if word == '0.0':
                        self.laptop_dict[category][column][word] += 0
                    else:
                        if year < Conf.YEAR_THRESHOLD or year == 0:
                            self.laptop_dict[category][column][word] += 0.5
                        else:
                            self.laptop_dict[category][column][word] += 1

    def save_results(self) -> None:
        """Saves the analysis results to JSON files."""
        os.makedirs(Conf.OUTPUT_PATH, exist_ok=True)

        def add_negative_scores(category: str, attribute: str, scores: dict):
            """Adds predefined negative scores based on category and attribute."""
            if attribute == 'CPU' and (category == 'gaming' or category == 'workstation'):
                scores.update({
                    '-i3': 1, '-r3': 1, '-pentium': 1, '-celeron': 1,
                    '-amd-a': 1, '-athlon': 1, '-intel-core-m': 1, '-atom': 1,
                    '-mediatek': 1, '-a4': 1, '-a6': 1, '-a8': 1, '-a9': 1,
                    '-a10': 1, '-a12': 1, '-Intel-core-2-duo': 1
                })
                if category == 'workstation':
                    scores.update({'-i5': 1, '-r5': 1})

            if attribute == 'RAM' and (category == 'gaming' or category == 'workstation'):
                for i in range(1, 8):
                    scores[f'-{i}'] = 1

        for category, attributes in self.laptop_dict.items():
            data_to_write = {}

            for attribute, word_freq in attributes.items():
                total_words = sum(word_freq.values())
                if total_words > 0:
                    scores = calculate_scores(word_freq, total_words)
                    if scores:
                        add_negative_scores(category, attribute, scores)
                        data_to_write[attribute] = scores

            file_path = os.path.join(Conf.OUTPUT_PATH, f"{category.capitalize()}.json")
            with open(file_path, "w", encoding="utf-8") as file:
                json.dump({category.capitalize(): data_to_write}, file, indent=2)


def calculate_scores(word_freq: Dict[str, int], total_words: int) -> Dict[str, float]:
    """
    Calculates normalized scores for words based on their frequency in a category.
    The function implements a scoring system where:
    1. Words with frequencies below average are filtered out
    2. Remaining words are scored on a scale from MIN_SCORE to MAX_SCORE
    3. Scores are calculated using min-max normalization: score = MIN_SCORE + (range_score * (freq - min_freq) / range_freq)

    Args:
        word_freq (Dict[str, int]): Dictionary mapping words to their frequency counts
            Example: {'laptop': 10, 'computer': 5, 'device': 2}
        total_words (int): Total number of words in the category, used for frequency normalization
            Examples: 17

    Returns:
        Dict[str, float]: Dictionary mapping words to their normalized scores (rounded to 2 decimals)


    Example:
        >>> word_freq = {'laptop': 10, 'computer': 5, 'device': 2}
        >>> total_words = 17
        >>> calculate_scores(word_freq, total_words)
        {'laptop': 0.9}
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
        if len(word_freq) == 1:
            return {word: 1}

        freq = count / total_words
        if freq >= avg_freq:
            score = (Conf.MIN_SCORE +
                     (range_score * (freq - min_freq) / range_freq)
                     if range_freq > 0 else Conf.MAX_SCORE)
            scores[word] = round(score, 2)

    return scores


def createPrototype():
    """Main function of the program."""
    try:
        print("Downloading NLTK resources...")
        nltk.download('stopwords')
        nltk.download('punkt_tab')
        nltk.download('wordnet')
        print("Resources downloaded successfully!")
        print("Loading Laptop data...")
        filepath = "../../Data/LaptopDataCleanedCategory.parquet"

        df = pd.read_parquet(os.path.abspath(filepath))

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
    createPrototype()
