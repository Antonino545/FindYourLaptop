import nltk
import pandas as pd
from jupyterlab.semver import Range
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
import string
import treetaggerwrapper
import os

# Variabili globali e preimpostazioni
language = "it"
genres = ['workstation', 'convertible', 'ultrabook', 'professional', 'education', 'gaming', 'chromebook', 'apple', 'netbook', 'everyday computing']
stop_words = stopwords.words('italian')
punctuation = list(string.punctuation) + ["...", "`"]
remove_words = stop_words + punctuation + ['os', 'gb', 'with', 'display', 'mojave', 'snow', 'white', 'leopard', 'lion', 'mountain', 'sierra', 'catalina', 'el', 'capitan', 'yosemite', 'mavericks', 'high','Unknown Resolution','unknown']

# Synonym mapping
synonym_mapping = {
    'applem1': 'm1',
    'm1': 'm1',
    'macbook': 'macbook',  # Keeping macbook as canonical
    'mac': 'macbook',       # Mapping mac to macbook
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

tagger = treetaggerwrapper.TreeTagger(TAGLANG=language, TAGDIR="/Users/antonino/Documents/tree-tagger")
dict = {}
path = "laptop_genres_prototypes/"
MIN_SCORE = 0.6
MAX_SCORE = 0.9

# Funzioni per il lemmatizzatore e gestione delle parole
def getLemma(word):
    tags = treetaggerwrapper.make_tags(tagger.tag_text(word))
    return tags[0].lemma.split(":")[0] if tags else word

def getTypeOfWord(word):
    tags = treetaggerwrapper.make_tags(tagger.tag_text(word))
    return tags[0].pos.split(":")[0] if tags else ""

def isNumber(word):
    return getTypeOfWord(word) == "NUM"

def isVerb(word):
    return getTypeOfWord(word) == "VER"

def isAdjective(word):
    return getTypeOfWord(word) == "ADJ"

def isAdverb(word):
    return getTypeOfWord(word) == "ADV"

def insertLaptopInDict(row):
    # Concatenare le caratteristiche principali del laptop come una "descrizione"
    CPUMODEL = row['CPU Model'] if not pd.isnull(row['CPU Model']) else ""

    category = row['Category'].lower()
    word_tokens = word_tokenize(CPUMODEL)
    verbo = None

    # Inseriamo le parole nel dizionario del genere
    for word in word_tokens:
        word = word.lower()
        if "'" in word:
            word = word.split("'")[1]

        # Check if the word is in the synonym mapping
        if word in synonym_mapping:
            word = synonym_mapping[word]

        if len(word) > 1 and word not in remove_words and not isNumber(word) and not isAdverb(word):
            word = getLemma(word)

            # Verifica il genere del laptop e inserisci nel dizionario
            if category in genres and category not in dict:
                dict[category] = {}
            if word not in dict[category]:
                dict[category][word] = 0
            dict[category][word] += 1

            if verbo is not None:
                if verbo not in dict[category]:
                    dict[category][verbo] = 0
                dict[category][verbo] += 1
                verbo = None

def writeWordInFile(file, word, value):
    file.write(f"{word}: {' ' * (20 - len(word))}{value}\n")

def main():
    # Caricamento del file CSV e elaborazione
    df = pd.read_csv("laptop.csv")
    print("Inizio elaborazione dei laptop...")
    print("Numero di laptop:", len(df))

    # Inserimento di ogni laptop nel dizionario
    for _, row in df.iterrows():
        insertLaptopInDict(row)

    # Creazione della directory di output se non esiste
    if not os.path.exists(path):
        os.makedirs(path)

    # Scrittura dei file prototipo per ciascun genere
    for category in dict:
        totWords = sum(dict[category].values())
        avgFreq = sum(count / totWords for count in dict[category].values()) / len(dict[category])
        minFreq = min(freq / totWords for word, freq in dict[category].items() if freq / totWords >= avgFreq)
        maxFreq = max(freq / totWords for word, freq in dict[category].items() if freq / totWords >= avgFreq)
        rangeFreq = maxFreq - minFreq
        rangeScore = MAX_SCORE - MIN_SCORE

        with open(f"{path}{category}.txt", "w", encoding="utf-8") as file:
            for word, count in sorted(dict[category].items(), key=lambda kv: kv[1], reverse=True):
                freq = count / totWords
                if freq >= avgFreq:
                    score = MIN_SCORE + (rangeScore * (freq - minFreq) / rangeFreq) if rangeFreq > 0 else MAX_SCORE
                    writeWordInFile(file, word, score)
                else:
                    break

    print("Prototipi generati nella cartella:", os.path.abspath(path))

if __name__ == "__main__":
    main()