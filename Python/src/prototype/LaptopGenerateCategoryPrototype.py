import json
import os
import re
import math
from collections import defaultdict
from typing import Dict, List

import pandas as pd

from src.prototype import Conf


def clean_word(word: str) -> str:
    """
    Cleans and normalizes a word.
    """
    if not isinstance(word, str):
        return ""
    if "'" in word:
        word = word.split("'")[1]
    word = word.lower()

    # Pattern to identify CPU terms (expanded)
    match = re.match(r'\b(r\d|i\d|celeron|pentium|ryzen|iu\d|ra\d|m[1-4]|snapdragon|ultra|core)\b', word)
    if match:
        return match.group(0)
    match = re.match(r'\b(athlon)\b', word)
    if match:
        return "athlon"
    return word


def should_keep_word(word: str) -> bool:
    return word not in Conf.IGNORE_WORDS and len(word) > 0 and word != '0.0'


def process_corpus(df: pd.DataFrame, categories: List[str]) -> Dict[str, Dict[str, Dict[str, int]]]:
    """
    Vectorized extraction of word frequencies for each category and column.
    """
    # Initialize data structure: laptop_dict[category][column][word] = count
    laptop_dict = {cat: {col: defaultdict(int) for col in Conf.LAPTOP_COLUMNS} for cat in categories}
    
    for category in categories:
        print(f"Processing category '{category}'...")
        # Create boolean mask for the category
        mask = df['MultiCategories'].astype(str).str.contains(category, case=False, na=False)
        cat_df = df[mask]
        
        for column in Conf.LAPTOP_COLUMNS:
            if column not in cat_df.columns:
                continue
            
            # Use pandas vectorized string operations where possible
            col_data = cat_df[column].astype(str).str.lower().str.split().dropna()
            if col_data.empty:
                continue
            
            all_words = [word for sublist in col_data if isinstance(sublist, list) for word in sublist]
            cleaned_words = [clean_word(w) for w in all_words]
            filtered_words = [w for w in cleaned_words if should_keep_word(w)]
            
            # Count frequencies
            for w in filtered_words:
                if w.startswith('windows'):
                    w = 'windows'
                laptop_dict[category][column][w] += 1
                
    return laptop_dict


def calculate_tfidf_scores(laptop_dict: Dict[str, Dict[str, Dict[str, int]]], categories: List[str]) -> Dict[str, Dict[str, Dict[str, float]]]:
    """
    Calculate TF-IDF scores and scale them to [MIN_SCORE, MAX_SCORE].
    """
    num_docs = len(categories)
    final_scores = {cat: {} for cat in categories}
    
    for column in Conf.LAPTOP_COLUMNS:
        # 1. Compute Document Frequency (DF) for each word in this column
        df_counts = defaultdict(int)
        for cat in categories:
            for word in laptop_dict[cat][column].keys():
                df_counts[word] += 1
                
        # 2. Compute TF-IDF for each word in each category
        for cat in categories:
            word_freqs = laptop_dict[cat][column]
            total_words = sum(word_freqs.values())
            if total_words == 0:
                continue
                
            tfidf_scores = {}
            for word, count in word_freqs.items():
                tf = count / total_words
                idf = math.log(num_docs / (df_counts[word])) + 1.0 # Adding 1 to avoid 0 IDF
                tfidf_scores[word] = tf * idf
                
            # 3. Scale scores to [Conf.MIN_SCORE, Conf.MAX_SCORE]
            if not tfidf_scores:
                continue
                
            if len(tfidf_scores) == 1:
                final_scores[cat][column] = {list(tfidf_scores.keys())[0]: 1.0}
                continue
                
            avg_score = sum(tfidf_scores.values()) / len(tfidf_scores)
            # Only keep words above average TF-IDF to filter noise
            valid_scores = {w: s for w, s in tfidf_scores.items() if s >= avg_score}
            
            if not valid_scores:
                continue
                
            min_score = min(valid_scores.values())
            max_score = max(valid_scores.values())
            range_score = Conf.MAX_SCORE - Conf.MIN_SCORE
            tf_range = max_score - min_score
            
            scaled_scores = {}
            for word, score in valid_scores.items():
                if tf_range > 0:
                    scaled = Conf.MIN_SCORE + (range_score * (score - min_score) / tf_range)
                else:
                    scaled = Conf.MAX_SCORE
                scaled_scores[word] = round(scaled, 2)
                
            final_scores[cat][column] = scaled_scores
            
    return final_scores


def apply_negative_rules(final_scores: Dict[str, Dict[str, Dict[str, float]]]) -> None:
    """
    Applies negative scoring rules defined in Conf.py.
    """
    rules = getattr(Conf, 'NEGATIVE_SCORING_RULES', {})
    for category, category_rules in rules.items():
        if category in final_scores:
            for attribute, negative_words in category_rules.items():
                if attribute not in final_scores[category]:
                    final_scores[category][attribute] = {}
                for word in negative_words:
                    final_scores[category][attribute][word] = 1.0


def save_results(final_scores: Dict[str, Dict[str, Dict[str, float]]]) -> None:
    os.makedirs(Conf.OUTPUT_PATH, exist_ok=True)
    for category, attributes in final_scores.items():
        if not attributes:
            continue
        file_path = os.path.join(Conf.OUTPUT_PATH, f"{category.capitalize()}.json")
        with open(file_path, "w", encoding="utf-8") as file:
            json.dump({category.capitalize(): attributes}, file, indent=2)


def generate_all_prototypes(df: pd.DataFrame, categories: List[str]):
    print("Extracting word frequencies...")
    laptop_dict = process_corpus(df, categories)
    
    print("Calculating TF-IDF scores...")
    final_scores = calculate_tfidf_scores(laptop_dict, categories)
    
    print("Applying negative scoring rules...")
    apply_negative_rules(final_scores)
    
    print(f"Saving results to {Conf.OUTPUT_PATH}...")
    save_results(final_scores)
    print("All categories processed successfully.")


if __name__ == "__main__":
    categoryes=['workstation','creative','travel','education','gaming','everyday','professional','office']
    try:
        print("Loading data from Parquet file...")
        df = pd.read_parquet(Conf.INPUT_PATH)
        print("Data loaded successfully.")
        generate_all_prototypes(df, categoryes)
    except Exception as e:
        print(f"An error occurred while loading or processing the data: {e}")
