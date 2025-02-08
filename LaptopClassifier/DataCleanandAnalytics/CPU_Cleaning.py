import re

import pandas as pd


def pulisci_modelli_cpu(df):
    """
    Pulisce e standardizza i nomi dei modelli CPU in un DataFrame.

    Args:
        df (pd.DataFrame): DataFrame con colonna 'CPU Model'

    Returns:
        pd.DataFrame: DataFrame con modelli CPU normalizzati
    """
    df = df.copy()
    # Gestisci i valori nulli: oppure rimuovili o sostituiscili con una stringa vuota
    df = df.dropna(subset=['CPU Model'])
    df['CPU Model'] = df['CPU Model'].astype(str).str.lower()

    sostituzioni = {
        r'\bi([3579])(\d{4}[A-Za-z]?)\b': r'i\1-\2',
        r'core-?i([3579])': r'i\1',
        r'inteli': 'i',
        r'intel-xeon': 'Intel-Xeon',
        r'_m': 'intel-core-m',
        r'intelatom': 'intel-atom',
        r'amdryzen|ryzen': 'r',
        r'r(\d)(\d{4})(u?)': r'r\1-\2\3',
        r'amda(\d)': r'amd-a\1',
        r'celeronn(\d{4})': r'celeron-n\1',
        r'celeron(\d{4})u': r'celeron-\1u',
        r' |-family': '-',
        r'pentiumother': 'pentium',
        r'core-i([3579])': r'i\1',
        r'i5-family': 'i5',
        r'i3-family': 'i3',
        r'i7-family': 'i7',
        r'i9-family': 'i9',
        r'intel-i5': 'i5',
        r'intel-i3': 'i3',
        r'intel-i7': 'i7',
        r'intel-i9': 'i9',
        r'amdathlonsilver(\d{4})u': r'amd-athlon-silver-\1u',
        r'amdathlongold(\d{4})u': r'amd-athlon-gold-\1u',
        r'intelpentiumsilvern(\d{4})': r'intel-pentium-silver-n\1',
        r'intelpentiumgold(\d{4})': r'intel-pentium-gold-\1',

    }

    for pattern, replacement in sostituzioni.items():
        df['CPU Model'] = df['CPU Model'].str.replace(pattern, replacement, regex=True)

    df['CPU Model'] = df['CPU Model'].str.replace(r'-+', '-', regex=True).str.strip('-')

    valori_non_validi = {'8032', 'intel-mobile-cpu', 'unknown'}
    return df[~df['CPU Model'].isin(valori_non_validi)]


def extract_cpu_from_title(title, current_cpu_model, brand):
    """Estrae il modello di CPU dal titolo"""
    pattern = (
        r"(Intel\s*(Core|Pentium|Celeron|Xeon|Atom|Evo)?\s*i?[3579][- ]?\d{3,4}[A-Z]?|"
        r"(Celeron|Pentium|Xeon|Athlon|Core|Ryzen|Threadripper)\s*\d+[- ]?\d{4}[A-Z]?|"
        r"i[3579][- ]?\d{4}[A-Z]?|"
        r"Ryzen\s*\d+[- ]?\d{4}[UHX]?|"
        r"Celeron\s*\d{4}[A-Z]?|"
        r"Celeron\s*N\d{4}|"
        r"Intel Core m\d|"
        r"PowerPC G\d|"
        r"Snapdragon\s*\d+(cx|Gen)?\s*\d?|"
        r"Exynos\s*\d+|"
        r"PowerPC G4|"
        r"A(10|12|13|14|8|9|6|4|2|1)-\d{3,4}[A-Z]?|"
        r"AMD Athlon (Gold|Silver) \d{3,4}U|"
        r"Intel\s*Core\s*H\s*Series|"
        r"M[1-5Y](\s*Pro|\s*Max|Ultra)?(?!\d)|"
        r"Intel\s*Pentium\s*Silver\s*N\d{4}|"
        r"AMD A[4-9]-Series|"
        r"AMD A(10|12|13|14|8|9|6|4|2|1))"
    )

    match = re.search(pattern, title, flags=re.IGNORECASE)

    if match:
        if re.search(r"M[1-9Y](\s*Pro|\s*Max|Ultra)?", match.group(0), flags=re.IGNORECASE):
            if brand.lower() == "apple":
                return match.group(0).upper().replace(" ", "")
            else:
                return current_cpu_model

        return match.group(0).strip().upper().replace(" ", "")
    else:
        return current_cpu_model
