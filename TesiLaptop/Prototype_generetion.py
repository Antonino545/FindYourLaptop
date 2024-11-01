import nltk
import pandas as pd
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
import string
import treetaggerwrapper
import os
from tqdm import tqdm
# Variabili globali e preimpostazioni
language = "it"
genres = ['workstation', 'convertible', 'ultrabook', 'professional', 'education', 'gaming', 'chromebook', 'apple',
          'netbook', 'everyday computing']
stop_words = stopwords.words('italian')
punctuation = list(string.punctuation) + ["...", "`"]
remove_words = stop_words + punctuation + ['os', 'gb', 'with', 'display', 'mojave', 'snow', 'white', 'leopard', 'lion',
                                           'mountain', 'sierra', 'catalina', 'el', 'capitan', 'yosemite', 'mavericks',
                                           'high', 'Unknown Resolution', 'unknown','/']

# Synonym mapping
synonym_mapping = {
    'applem1': 'm1',
    'm1': 'm1',
    'macbook': 'macbook',
    'mac': 'macbook',
    'macbookpro': 'macbook pro',
    'macbookair': 'macbook air',
    'macbookpro13': 'macbook pro 13',
    'macbookpro15': 'macbook pro 15',
    'macbookpro16': 'macbook pro 16',
    '1920x1080': 'full hd',
    'fullhd': 'full hd',
    'full-hd': 'full hd',
    'hd': 'hd',
    '1366x768': 'hd',
    '1280x800': 'hd',
    '2560x1600': 'retina',
    'retina': 'retina',
    'retinadisplay': 'retina',
    'retina display': 'retina',
}
MIN_SCORE = 0.6
MAX_SCORE = 0.9
# TreeTagger configuration
tagger = treetaggerwrapper.TreeTagger(TAGLANG=language, TAGDIR="/Users/antonino/Documents/tree-tagger")
laptop_dict = {}
path = "laptop_genres_prototypes/"


# Functions for word processing
def getLemma(word):
    # If the word is numeric, return it directly
    if word.isdigit():
        return word

    # Otherwise, use TreeTagger for lemmatization
    tags = treetaggerwrapper.make_tags(tagger.tag_text(word))
    return tags[0].lemma.split(":")[0] if tags else word


def getTypeOfWord(word):
    tags = treetaggerwrapper.make_tags(tagger.tag_text(word))
    return tags[0].pos.split(":")[0] if tags else ""


def isNumber(word):
    return getTypeOfWord(word) == "NUM"


def isAdverb(word):
    return getTypeOfWord(word) == "ADV"


def insertLaptopInDict(row):
    columns = [
        'Hard Drive', 'CPU Model', 'Graphics Coprocessor', 'Graphics Card Ram Size',
        'Brand', 'Series', 'Operating System', 'Item Weight (kg)',
        'Screen Resolution', 'Ram (GB)', 'Length', 'Width', 'Height', 'GraficDedication'
    ]

    category = row['Category'].lower()
    if category not in laptop_dict:
        laptop_dict[category] = {column: {} for column in columns}

    for column in columns:
        ColRow = str(row[column]) if not pd.isnull(row[column]) else ""
        word_tokens = word_tokenize(ColRow)

        for word in word_tokens:
            word = word.lower()
            if "'" in word:
                word = word.split("'")[1]

            if word in synonym_mapping:
                word = synonym_mapping[word]

            if len(word) > 1 and word not in remove_words and word != "@card@" and not isAdverb(word):
                # Skip isNumber check for 'Ram (GB)' column only
                if column != 'Ram (GB)' and isNumber(word):
                    continue

                word = getLemma(word)

                if word not in laptop_dict[category][column]:
                    laptop_dict[category][column][word] = 0
                laptop_dict[category][column][word] += 1

def printCategoryDataWithScore():
    for category, attributes in laptop_dict.items():
        # Apri un file per ogni categoria
        file_path = os.path.join(path, f"{category.capitalize()}.txt")
        with open(file_path, "w", encoding="utf-8") as file:
            file.write(f"{category.capitalize()}: {{\n")  # Start category block

            for attribute, word_freq in attributes.items():
                # Calcola la frequenza totale per l'attributo
                totWords = sum(word_freq.values())

                # Salta l'attributo se non ci sono parole (totWords == 0)
                if totWords == 0:
                    continue

                avgFreq = sum(count / totWords for count in word_freq.values()) / len(word_freq)
                minFreq = min((count / totWords) for count in word_freq.values() if (count / totWords) >= avgFreq)
                maxFreq = max((count / totWords) for count in word_freq.values() if (count / totWords) >= avgFreq)
                rangeFreq = maxFreq - minFreq
                rangeScore = MAX_SCORE - MIN_SCORE

                file.write(f"  {attribute}: {{\n")  # Start attribute block

                for word, count in sorted(word_freq.items(), key=lambda kv: kv[1], reverse=True):
                    freq = count / totWords
                    if freq >= avgFreq:
                        # Calcola lo score basato sul range per l'attributo
                        score = (MIN_SCORE + (rangeScore * (freq - minFreq) / rangeFreq)
                                 if rangeFreq > 0 else MAX_SCORE)
                        file.write(f"    {word}: {score:.2f}\n")  # Print score for each word

                file.write("  }}\n")  # End attribute block

            file.write("}}\n")  # End category block

    print("Files generated in the directory:", os.path.abspath(path))


# Your other code here, including the definition of insertLaptopInDict and printCategoryDataWithScore

def main():
    # Load the CSV and process each row
    df = pd.read_csv("../Data/laptop.csv")
    print("Inizio elaborazione dei laptop...")
    print("Numero di laptop:", len(df))

    # Insert each laptop's data into the dictionary with a progress bar
    for _, row in tqdm(df.iterrows(), total=len(df), desc="Elaborazione laptop"):
        insertLaptopInDict(row)

    # Print the structured data
    printCategoryDataWithScore()  # Call the function to print the structured data

    # Create output directory if it doesn't exist
    if not os.path.exists(path):
        os.makedirs(path)

    print("Prototipi generati nella cartella:", os.path.abspath(path))


if __name__ == "__main__":
    main()
