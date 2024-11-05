import os
import re
import string
import pandas as pd
import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from tqdm import tqdm
from collections import defaultdict

# Ensure necessary NLTK data is downloaded
nltk.download('punkt')  # Download tokenizer for splitting text into words
nltk.download('wordnet')  # Download WordNet dictionary for lemmatization
nltk.download('stopwords')  # Download list of English stop words

# Global variables and settings
language = "english"  # Set language to English
genres = ['workstation', 'convertible', 'ultrabook', 'professional',
          'education', 'gaming', 'chromebook', 'apple',
          'netbook', 'everyday computing']  # Laptop genres to consider

# Create list of English stop words and punctuation
stop_words = stopwords.words('english')  # Stop words like "the", "a", etc.
punctuation = list(string.punctuation) + ["..."]  # Punctuation to remove
remove_words = stop_words + punctuation + [  # Words to remove from text processing
    'os', 'gb', 'with', 'display', 'mojave', 'snow', 'white',
    'leopard', 'lion', 'mountain', 'sierra', 'catalina',
    'el', 'capitan', 'yosemite', 'mavericks', 'high',
    'Unknown Resolution', 'unknown', '/', 'resolution', '0.0', 'ssd', 'hdd', 'hd',
    'fhd', 'uhd', 'qhd', 'wqhd', 'whd', 'wxga', 'wxga+', 'hybrid', 'no', 'yes',
    'to', 'pcie', 'is', 'graphic','cpu','gma','--']

# Define patterns to remove from titles
title_remove_patterns = [
    r'202[0-9]',  # Matches any year from 2020 to 2024
    'ottimizzato', 'versione',
    r'intel|amd|ryzen|nvidia|geforce|mx|rtx|gtx|core|pentium|celeron|atom|xeon|m1',  # Combined CPU brands
    r'dual-core|quad-core|hexa-core|octa-core|dec-core|hexadeca-core|octadeca-core|decadeca-core',  # Combined cores
    r'\b(8|16|32|64|128|256|512|1|2|4)\s*(gb|giga|tb|tera|terabyte)\b',  # Matches storage sizes
    r'\b([0-5](\.\d+)?|5\.5)ghz\b',  # Matches frequencies from 0.0ghz to 5.5ghz
    r'\b([0-5](\.\d+)?|5\.5)\b',  # Matches frequencies from 0.0ghz to 5.5ghz
    r'ghz|mhz|hz|tb|gb|mb|kb|b|tb/s|gb/s|mb/s|kb/s|b/s',  # Combined unit types
    r'n\d\d\d\d+',  # Matches N3450, N4200, etc.
    r'm\d+',  # Matches M2, M1, etc.
    r'i[3579]',  # Matches i3, i5, i7, i9
    'ram','drive','inch','hard','memory','processor','solid','state','x2','chip''version','renewed','gpu','flash','camera','notebook','superdrive'
    'refurbished','acer','asus','dell','hp','lenovo','toshiba']


# Synonym mapping to unify naming variants
synonym_mapping = {
    'applem1': 'm1',
    'm1': 'm1',
    'macbook': 'macbook',
    'mac': 'macbook',
    'quad': 'quad-core',
    'dual': 'dual-core',
    'macbook pro': 'macbookpro',
    'macbook air': 'macbookair',
    'aceraspire': 'aspire',
}

# Scoring constants
MIN_SCORE = 0.6  # Minimum score
MAX_SCORE = 0.9  # Maximum score

# Initialize the laptop dictionary
laptop_dict = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))

# Define output path for category prototype files
output_path = "laptop_genres_prototypes/"

# Initialize the WordNet lemmatizer
lemmatizer = WordNetLemmatizer()


def getLemma(word):
    """
    Lemmatizes a word, returning its base form.
    If the word is numeric, it returns the original.

    Args:
        word (str): The word to lemmatize.

    Returns:
        str: The lemmatized word or the original if numeric.
    """
    if word.isdigit():
        return word  # Return number as is
    return lemmatizer.lemmatize(word)  # Return lemmatized word


def insertLaptopInDict(row):
    """
    Inserts laptop data into the laptop_dict.
    Categorizes data based on various laptop attributes.

    Args:
        row (pd.Series): A row of the DataFrame containing laptop data.
    """
    # List of columns of interest
    columns = [
        'title', 'Hard Drive', 'CPU Model', 'Graphics Coprocessor',
        'Graphics Card Ram Size', 'Brand', 'Series',
        'Operating System', 'Item Weight (kg)', 'Screen Resolution',
        'Ram (GB)', 'Length', 'Width', 'Height', 'GraficDedication'
    ]

    # Normalize the category name
    category = row['Category'].lower()

    # Process each relevant column
    for column in columns:
        col_value = str(row[column]) if not pd.isnull(row[column]) else ""
        # Normalize resolution formats
        word_tokens = word_tokenize(col_value.lower())  # Tokenize and convert to lowercase

        for word in word_tokens:
            # Handle apostrophes and synonym mapping
            word = word.split("'")[1] if "'" in word else word
            word = synonym_mapping.get(word, word)

            # Filter words based on criteria
            if (len(word) > 1 and word != "@card@" and
                    (column != 'title' or not re.match(r'^\d+$', word)) and  # Exclude numbers only if in title
                    (column != 'title' or not any(re.match(pattern, word) for pattern in title_remove_patterns)) and
                    word not in remove_words):
                word = getLemma(word)  # Lemmatize the word
                laptop_dict[category][column][word] += 1  # Increment word count

import json


def printCategoryDataWithScore():
    for category, attributes in laptop_dict.items():
        file_path = os.path.join(output_path, f"{category.capitalize()}.json")

        data_to_write = {}

        # Collect words from title
        title_word_freq = attributes.get('title', {})
        title_words = set(title_word_freq.keys())  # Get words from the title

        # Collect all words from other attributes to remove from the title
        exclusion_words = set()
        for attr, word_freq in attributes.items():
            if attr != 'title':
                exclusion_words.update(word_freq.keys())

        # Remove words in the exclusion set from the title
        title_words -= exclusion_words

        # Update title_word_freq to exclude these words
        for word in list(title_word_freq.keys()):
            if word not in title_words:
                del title_word_freq[word]

        # Update the title in attributes
        attributes['title'] = title_word_freq

        for attribute, word_freq in attributes.items():
            total_words = sum(word_freq.values())
            if total_words == 0:
                continue

            # Calculate average, min, max frequencies
            avg_freq = sum(count / total_words for count in word_freq.values()) / len(word_freq)
            min_freq = min((count / total_words) for count in word_freq.values() if (count / total_words) >= avg_freq)
            max_freq = max((count / total_words) for count in word_freq.values() if (count / total_words) >= avg_freq)
            range_freq = max_freq - min_freq
            range_score = MAX_SCORE - MIN_SCORE

            attribute_data = {}
            for word, count in sorted(word_freq.items(), key=lambda kv: kv[1], reverse=True):
                freq = count / total_words
                if freq >= avg_freq:  # Only consider frequency for scoring
                    score = (MIN_SCORE + (range_score * (freq - min_freq) / range_freq)
                             if range_freq > 0 else MAX_SCORE)
                    attribute_data[word] = round(score, 2)

            if attribute_data:
                data_to_write[attribute] = attribute_data

        with open(file_path, "w", encoding="utf-8") as file:
            json.dump({category.capitalize(): data_to_write}, file, indent=2)

def main():
    """
    Main function to execute the laptop data processing.
    Loads data from a CSV file, processes each row, and generates output files
    containing prototypes for laptop categories.
    """
    # Load the CSV containing laptop data
    try:
        df = pd.read_csv("../Data/laptop.csv")
        print("Starting laptop processing...")
        print("Total laptops:", len(df))  # Print the total number of laptops in the dataset

        # Create output directory if it does not exist
        if not os.path.exists(output_path):
            os.makedirs(output_path)


        # Insert data for each laptop into the dictionary with a progress bar
        for _, row in tqdm(df.iterrows(), total=len(df), desc="Processing laptops"):
            insertLaptopInDict(row)

        print("Finished processing laptops.")

        # Generate and save category data
        printCategoryDataWithScore()
        print("Category prototypes saved in 'laptop_genres_prototypes/'.")

    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    main()
