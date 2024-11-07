import os
import re
import string
import json
import pandas as pd
import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from tqdm import tqdm
from collections import defaultdict

# Ensure necessary NLTK data is downloaded
nltk.download('punkt')
nltk.download('wordnet')
nltk.download('stopwords')

# Constants and global settings
LANGUAGE = "english"
GENRES = ['workstation', 'convertible', 'ultrabook', 'professional', 'education',
          'gaming', 'chromebook', 'apple', 'netbook', 'everyday computing']
STOP_WORDS = set(stopwords.words(LANGUAGE))
PUNCTUATION = set(string.punctuation + "...")
REMOVE_WORDS = STOP_WORDS | PUNCTUATION | {
    'os', 'gb', 'display', 'mojave', 'leopard', 'lion', 'sierra', 'catalina',
    'el', 'capitan', 'resolution', 'ssd', 'hdd', 'hd', 'fhd', 'uhd', 'qhd',
    'wqhd', 'hybrid', 'no', 'yes', 'pcie', 'graphic', 'cpu', 'gma', '--','see-more',
}
TITLE_REMOVE_PATTERNS = [
    r'intel|amd|ryzen|nvidia|geforce|mx|rtx|gtx|core|pentium|celeron|atom|xeon|m1',  # Combined CPU brands
    r'dual-core|quad-core|hexa-core|octa-core|dec-core|hexadeca-core|octadeca-core|decadeca-core',  # Combined cores
    r'\b(8|16|32|64|128|256|512|1|2|4)\s*(gb|giga|tb|tera|terabyte)\b',  # Matches storage sizes
    r'\b([0-5](\.\d+)?|5\.5)ghz\b',  # Matches frequencies from 0.0ghz to 5.5ghz
    r'\b([0-5](\.\d+)?|5\.5)\b',  # Matches frequencies from 0.0ghz to 5.5ghz
    r'ghz|mhz|hz|tb|gb|mb|kb|b|tb/s|gb/s|mb/s|kb/s|b/s',  # Combined unit types
    r'n\d\d\d\d+',  # Matches N3450, N4200, etc.
    r'm\d+',  # Matches M2, M1, etc.
    r'i[3579]',  # Matches i3, i5, i7, i9
    r'\b\d+\s*(g|gb|tb|th|th generation)\b'
    , 'refurbished', 'acer', 'asus', 'dell', 'hp', 'lenovo', 'toshiba', 'gen', 'th', 'ti', 'old', 'new'
    ,r'\b\d+(\.\d+)?-inch\b',
]


SYNONYM_MAPPING = {
    'applem1': 'm1', 'm1': 'm1', 'macbook': 'macbook', 'mac': 'macbook',
    'quad': 'quad-core', 'dual': 'dual-core', 'macbook pro': 'macbookpro'
}
MIN_SCORE = 0.6
MAX_SCORE = 0.9
OUTPUT_PATH = "laptop_genres_prototypes/"
lemmatizer = WordNetLemmatizer()
laptop_dict = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))


def get_lemma(word):
    return word if word.isdigit() else lemmatizer.lemmatize(word)


def insert_laptop_in_dict(row):
    category = row['Category'].lower()
    columns = ['title', 'Hard Drive', 'CPU Model', 'Graphics Coprocessor',
               'Graphics Card Ram Size', 'Brand', 'Series', 'Operating System',
               'Item Weight (kg)', 'Screen Resolution', 'Ram (GB)', 'Length',
               'Width', 'Height', 'GraficDedication','Screen Size (inch)']

    for column in columns:
        col_value = str(row[column]) if not pd.isnull(row[column]) else ""
        word_tokens = [w.lower() for w in word_tokenize(col_value)]

        for word in word_tokens:
            word = word.split("'")[1] if "'" in word else word
            word = SYNONYM_MAPPING.get(word, word)

            if len(word) > 1 and word not in REMOVE_WORDS:
                if column == 'title' and (any(re.match(pattern, word) for pattern in TITLE_REMOVE_PATTERNS) or word.isdigit()):
                    continue
                word = get_lemma(word)
                laptop_dict[category][column][word] += 1


def calculate_word_scores(word_freq, total_words):
    avg_freq = sum(count / total_words for count in word_freq.values()) / len(word_freq)
    min_freq = min((count / total_words) for count in word_freq.values() if count / total_words >= avg_freq)
    max_freq = max((count / total_words) for count in word_freq.values() if count / total_words >= avg_freq)
    range_freq = max_freq - min_freq
    range_score = MAX_SCORE - MIN_SCORE

    attribute_data = {}
    for word, count in word_freq.items():
        freq = count / total_words
        if freq >= avg_freq:
            score = MIN_SCORE + (range_score * (freq - min_freq) / range_freq) if range_freq > 0 else MAX_SCORE
            attribute_data[word] = round(score, 2)

    return attribute_data


def print_category_data_with_score():
    for category, attributes in laptop_dict.items():
        file_path = os.path.join(OUTPUT_PATH, f"{category.capitalize()}.json")
        data_to_write = {}

        title_word_freq = attributes.get('title', {})
        title_words = set(title_word_freq.keys())
        exclusion_words = {word for attr, words in attributes.items() if attr != 'title' for word in words}
        title_words -= exclusion_words

        attributes['title'] = {word: title_word_freq[word] for word in title_words}

        for attribute, word_freq in attributes.items():
            total_words = sum(word_freq.values())
            if total_words > 0:
                attribute_data = calculate_word_scores(word_freq, total_words)
                if attribute_data:
                    data_to_write[attribute] = attribute_data

        with open(file_path, "w", encoding="utf-8") as file:
            json.dump({category.capitalize(): data_to_write}, file, indent=2)


def main():
    try:
        df = pd.read_csv("../Data/laptop.csv")
        print("Starting laptop processing...")
        print("Total laptops:", len(df))

        if not os.path.exists(OUTPUT_PATH):
            os.makedirs(OUTPUT_PATH)

        for _, row in tqdm(df.iterrows(), total=len(df), desc="Processing laptops"):
            insert_laptop_in_dict(row)

        print("Finished processing laptops.")
        print_category_data_with_score()
        print(f"Category prototypes saved in '{OUTPUT_PATH}'.")
    except Exception as e:
        print(f"An error occurred: {e}")


if __name__ == "__main__":
    main()
