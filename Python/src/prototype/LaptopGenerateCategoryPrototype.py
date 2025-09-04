import json
import os
import re
from collections import defaultdict
from typing import Dict

import pandas as pd

from Python.src.prototype import Conf


def clean_word(word: str) -> str:
    """
    Cleans and normalizes a word:
      - If it contains an apostrophe, extracts the part after it.
      - Converts to lowercase.
      - For words representing CPUs (e.g., r7, i7, celeron, pentium, ryzen),
        returns the match.
    Args:
        word (str): The word to clean.
    Returns:
        str: The normalized word.
    """
    if "'" in word:
        word = word.split("'")[1]
    word = word.lower()

    # Pattern to identify specific CPU terms
    match = re.match(r'\b(r\d|i\d|celeron|pentium|ryzen)\b', word)
    if match:
        return match.group(0)
    match = re.match(r'\b(amd-athlon-gold|intel-pentium-silver|amd-athlon-silver)\b', word)
    if match:
        return match.group(0)
    return word


def calculate_scores(word_freq: Dict[str, int], total_words: int) -> Dict[str, float]:
    """
    Calculates scores for each word based on its relative frequency.
    Args:
        word_freq (Dict[str, int]): Dictionary word -> frequency.
        total_words (int): Total number of words (for normalization).
    Returns:
        Dict[str, float]: Dictionary word -> normalized score.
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
        # If there is only one word, return a score of 1.0
        if len(word_freq) == 1:
            return {word: 1.0}
        freq = count / total_words
        if freq >= avg_freq:
            score = (Conf.MIN_SCORE +
                     (range_score * (freq - min_freq) / range_freq)
                     if range_freq > 0 else Conf.MAX_SCORE)
            scores[word] = round(score, 2)
    return scores


def should_keep_word(word: str) -> bool:
    """
    Determines if the word should be kept for processing.
    Args:
        word (str): The word to evaluate.
    Returns:
        bool: True if the word should be kept, False otherwise.
    """
    return word not in Conf.IGNORE_WORDS


def add_negative_scores(category: str, attribute: str, scores: dict) -> None:
    """
    Adds negative scores for specific attributes based on the category.
    Args:
        category (str): Laptop category.
        attribute (str): Attribute (e.g., CPU, RAM).
        scores (dict): Dictionary of scores to update.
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
    if attribute == 'ItemWeight' and category in ['travel']:
        scores.update({
            '-Heavy': 1, '-Very-Heavy': 1,
        })



laptop_dict = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))


def process_laptop(row: pd.Series, category: str) -> None:
    """
    Processes a single row of the DataFrame and updates word frequencies
    in the laptop_dict structure.
    Args:
        row (pd.Series): A row from the DataFrame containing laptop data.
        category (str): The category being processed.
    """
    for column in Conf.LAPTOP_COLUMNS:
        if column not in row:
            # Optionally print a warning for missing columns
            # print(f"Warning: Column '{column}' not found in DataFrame. Skipping.")
            continue
        col_value = str(row[column]) if not pd.isnull(row[column]) else ""
        for word in col_value.split():
            word = clean_word(word)
            if should_keep_word(word):
                # Normalize all variants of 'windows'
                if word.startswith('windows'):
                    word = 'windows'
                # Special handling for '0.0'
                if word == '0.0':
                    laptop_dict[category][column][word] += 0
                else:
                    laptop_dict[category][column][word] += 1


def save_results(category: str) -> None:
    """
    Calculates the scores for each attribute of the given category and saves the results
    to a JSON file in the output folder.
    """
    os.makedirs(Conf.OUTPUT_PATH, exist_ok=True)
    attributes = laptop_dict[category]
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


def create_prototype(category: str, df: pd.DataFrame):
    """
    Creates the prototype for a single laptop category by processing the dataset and generating
    scores for each attribute.
    Args:
        category (str): The category to process.
        df (pd.DataFrame): The DataFrame containing the laptops for this category.
    """
    try:
        print(f"Processing {len(df)} laptop entries in category '{category}'...")
        count = 0
        for _id, row in df.iterrows():
            # Check if the laptop belongs to the current category
            # Adjust 'categories' to the actual column name if different
            categories = row.get('MultiCategories', None)
            if categories is None:
                continue
            # If categories is a string, split by comma or semicolon
            if isinstance(categories, str):
                categories_list = [c.strip().lower() for c in re.split(r'[;,]', categories)]
            elif isinstance(categories, list):
                categories_list = [c.strip().lower() for c in categories]
            else:
                continue
            if category.lower() in categories_list:
                process_laptop(row, category.lower())
                count += 1
        print(f"Processing complete. {count} laptops matched category '{category}'.")
        save_results(category.lower())
        print(f"Results saved to {Conf.OUTPUT_PATH}.")
    except Exception as e:
        print(f"An error occurred while processing the data for {category}: {e}")




if __name__ == "__main__":
    categoryes=['workstation','creative','travel','education','gaming','everyday','professional','business']
    try:
        print("Loading data from Parquet file...")
        df = pd.read_parquet(Conf.INPUT_PATH)
        print("data loaded successfully.")
        print(f"Processing {len(df)} laptop entries...")
        for category in categoryes:
            create_prototype(category, df)
        print("All categories processed successfully.")
    except Exception as e:
        print(f"An error occurred while loading or processing the data: {e}")
