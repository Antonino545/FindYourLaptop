import os
import re
import string
import pandas as pd
import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from tqdm import tqdm

# Assicurati che i dati necessari di NLTK siano scaricati
nltk.download('punkt')      # Scarica il tokenizer per suddividere il testo in parole
nltk.download('wordnet')    # Scarica il dizionario WordNet per la lemmatizzazione
nltk.download('stopwords')   # Scarica la lista delle stop words in italiano

# Variabili globali e impostazioni
language = "it"  # Lingua impostata su italiano
genres = ['workstation', 'convertible', 'ultrabook', 'professional',
          'education', 'gaming', 'chromebook', 'apple',
          'netbook', 'everyday computing']  # Generi di laptop da considerare

# Creazione della lista di stop words italiane e punteggiatura
stop_words = stopwords.words('italian')  # Stop words in italiano
punctuation = list(string.punctuation) + ["...", "`"]  # Punteggiatura da rimuovere
remove_words = stop_words + punctuation + [  # Parole da rimuovere
    'os', 'gb', 'with', 'display', 'mojave', 'snow', 'white',
    'leopard', 'lion', 'mountain', 'sierra', 'catalina',
    'el', 'capitan', 'yosemite', 'mavericks', 'high',
    'Unknown Resolution', 'unknown', '/', 'resolution', '0.0','ssd','hdd','hd','fhd','uhd','qhd','wqhd','whd','wxga','wxga+','hybrid','no','yes','to','pcie','is','graphic'
]

# Mappatura dei sinonimi per uniformare le varianti di nomi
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
}

# Costanti per il calcolo dei punteggi
MIN_SCORE = 0.6  # Punteggio minimo
MAX_SCORE = 0.9  # Punteggio massimo
laptop_dict = {}  # Dizionario per memorizzare le informazioni sui laptop
path = "laptop_genres_prototypes/"  # Percorso per la directory di output
lemmatizer = WordNetLemmatizer()  # Inizializza il lemmatizzatore

# Funzioni per l'elaborazione delle parole
def getLemma(word):
    """
    Lemmatizza una parola, restituendo la sua forma base.
    Se la parola è numerica, viene restituita senza modifica.

    Args:
        word (str): La parola da lemmatizzare.

    Returns:
        str: La parola lemmatizzata se non è numerica, altrimenti la parola originale.
    """
    if word.isdigit():
        return word  # Restituisce il numero senza modifiche
    return lemmatizer.lemmatize(word)  # Restituisce la forma lemmatizzata della parola

def isNumber(word):
    """
    Verifica se una parola è un numero.

    Args:
        word (str): La parola da verificare.

    Returns:
        bool: True se la parola è un numero, False altrimenti.
    """
    return word.isdigit()  # Restituisce True se la parola è composta solo da cifre

def isAdverb(word):
    """
    Controlla se una parola è un avverbio. Questa funzione attualmente restituisce False
    in quanto non viene implementato il tagging delle parti del discorso.

    Args:
        word (str): La parola da controllare.

    Returns:
        bool: False, poiché non stiamo utilizzando il tagging POS.
    """
    return False  # Funzione placeholder; modifica secondo necessità

def insertLaptopInDict(row):
    """
    Inserisce i dati del laptop nel dizionario laptop_dict.
    Categorizza i dati in base ai vari attributi del laptop.

    Args:
        row (pd.Series): Una riga del DataFrame contenente i dati del laptop.
    """
    # Elenco delle colonne di interesse
    columns = [
        'Hard Drive', 'CPU Model', 'Graphics Coprocessor', 'Graphics Card Ram Size',
        'Brand', 'Series', 'Operating System', 'Item Weight (kg)',
        'Screen Resolution', 'Ram (GB)', 'Length', 'Width', 'Height', 'GraficDedication'
    ]

    # Normalizza il nome della categoria
    category = row['Category'].lower()
    if category not in laptop_dict:
        # Inizializza il dizionario per la categoria se non esiste
        laptop_dict[category] = {column: {} for column in columns}

    for column in columns:
        # Estrae il valore della colonna e gestisce i valori NaN
        ColRow = str(row[column]) if not pd.isnull(row[column]) else ""

        # Sostituisce i formati di risoluzione con un segnaposto unico
        ColRow = re.sub(r'(\d{1,4})\s*x\s*(\d{1,4})', r'\1x\2', ColRow)

        # Tokenizza il testo della colonna
        word_tokens = word_tokenize(ColRow)

        for word in word_tokens:
            word = word.lower()  # Normalizza la parola in minuscolo
            if "'" in word:
                word = word.split("'")[1]  # Gestisce le apostrofi

            if word in synonym_mapping:
                word = synonym_mapping[word]  # Sostituisce il sinonimo

            # Filtra parole in base alla loro lunghezza e presenza in remove_words
            if len(word) > 1 and word not in remove_words and word != "@card@" and not isAdverb(word):
                # Salta il controllo isNumber solo per 'Ram (GB)' e 'Screen Resolution'


                word = getLemma(word)  # Lemmatizza la parola

                # Aggiorna il conteggio della parola nel dizionario
                if word not in laptop_dict[category][column]:
                    laptop_dict[category][column][word] = 0
                laptop_dict[category][column][word] += 1  # Incrementa il conteggio

def printCategoryDataWithScore():
    """
    Stampa i dati delle categorie nel dizionario laptop_dict in file di testo
    separati, calcolando e normalizzando i punteggi per ogni parola in base alla
    loro frequenza.

    Ogni file contiene le parole associate ad ogni attributo del laptop
    e il relativo punteggio, che indica l'importanza relativa di ciascuna parola
    all'interno della categoria.
    """
    for category, attributes in laptop_dict.items():
        # Crea un file di testo per ogni categoria
        file_path = os.path.join(path, f"{category.capitalize()}.txt")
        with open(file_path, "w", encoding="utf-8") as file:
            file.write(f"{category.capitalize()}: {{\n")  # Inizio del blocco categoria

            for attribute, word_freq in attributes.items():
                # Calcola la frequenza totale delle parole per l'attributo
                totWords = sum(word_freq.values())

                # Salta l'attributo se non ci sono parole
                if totWords == 0:
                    continue

                # Calcola la frequenza media delle parole
                avgFreq = sum(count / totWords for count in word_freq.values()) / len(word_freq)
                minFreq = min((count / totWords) for count in word_freq.values() if (count / totWords) >= avgFreq)
                maxFreq = max((count / totWords) for count in word_freq.values() if (count / totWords) >= avgFreq)
                rangeFreq = maxFreq - minFreq
                rangeScore = MAX_SCORE - MIN_SCORE

                file.write(f"  {attribute}: {{\n")  # Inizio del blocco attributo

                # Scrive le parole e i loro punteggi nel file
                for word, count in sorted(word_freq.items(), key=lambda kv: kv[1], reverse=True):
                    freq = count / totWords  # Calcola la frequenza normalizzata della parola
                    if freq >= avgFreq:  # Considera solo parole con frequenza superiore alla media
                        # Calcola il punteggio basato sull'intervallo per l'attributo
                        score = (MIN_SCORE + (rangeScore * (freq - minFreq) / rangeFreq)
                                 if rangeFreq > 0 else MAX_SCORE)
                        file.write(f"    {word}: {score:.2f}\n")  # Stampa il punteggio per ogni parola

                file.write("  }}\n")  # Fine del blocco attributo

            file.write("}}\n")  # Fine del blocco categoria

def main():
    """
    Funzione principale per eseguire l'elaborazione dei dati dei laptop.
    Carica i dati da un file CSV, elabora ogni riga e genera file di output
    contenenti i prototipi delle categorie di laptop.
    """
    # Carica il CSV contenente i dati sui laptop
    df = pd.read_csv("../Data/laptop.csv")
    print("Inizio elaborazione dei laptop...")
    print("Numero di laptop:", len(df))  # Stampa il numero totale di laptop nel dataset

    # Crea la directory di output se non esiste
    if not os.path.exists(path):
        os.makedirs(path)

    # Inserisce i dati di ogni laptop nel dizionario con una barra di avanzamento
    for _, row in tqdm(df.iterrows(), total=len(df), desc="Elaborazione laptop"):
        insertLaptopInDict(row)

    # Stampa i dati strutturati in file di output
    printCategoryDataWithScore()  # Chiama la funzione per stampare i dati strutturati

    print("Prototipi generati nella cartella:", os.path.abspath(path))  # Stampa il percorso della cartella di output

if __name__ == "__main__":
    main()  # Esegue la funzione principale
