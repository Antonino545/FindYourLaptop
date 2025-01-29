import re

import numpy as np
import pandas as pd


def process_laptop_dimensions(df, dimension_column='Product Dimensions'):
    """
    Processa le dimensioni dei laptop in colonne numeriche separate per lunghezza, larghezza e altezza.
    Converte le misure da pollici a centimetri solo se specificato in pollici.

    Parametri:
    df (pandas.DataFrame): DataFrame contenente informazioni sui laptop
    dimension_column (str): Nome della colonna contenente le dimensioni

    Ritorna:
    pandas.DataFrame: DataFrame con colonne di dimensioni processate
    """
    df_processed = df.copy()

    def clean_dimension_string(dim_str):
        """Pulisce la stringa delle dimensioni e standardizza il formato"""
        if pd.isna(dim_str):
            return None, False

        contains_inches = bool(re.search(r'inches|inch|"', dim_str, flags=re.IGNORECASE))
        cleaned = re.sub(r'inches|"|\binch(es)?\b|[whd]', '', dim_str.lower(), flags=re.IGNORECASE)
        cleaned = re.sub(r'\s*[×*]\s*', ' x ', cleaned)

        return cleaned.strip(), contains_inches

    def extract_measurements(dim_str):
        """Estrae le misure numeriche dalla stringa delle dimensioni pulita"""
        if pd.isna(dim_str):
            return [np.nan, np.nan, np.nan]

        parts = dim_str.split('x')
        if len(parts) != 3:
            return [np.nan, np.nan, np.nan]

        measurements = []
        for part in parts:
            match = re.search(r'(\d+\.?\d*)', part.strip())
            measurements.append(float(match.group(1)) if match else np.nan)

        return measurements

    df_processed[['cleaned_dimensions', 'contains_inches']] = df_processed[dimension_column].apply(
        lambda x: pd.Series(clean_dimension_string(x))
    )

    dimensions = df_processed['cleaned_dimensions'].apply(extract_measurements)

    for i, dim in enumerate(['Length', 'Width', 'Height']):
        df_processed[dim] = dimensions.apply(lambda x: x[i])
        df_processed[dim] = df_processed.apply(
            lambda row: row[dim] * 2.54 if row['contains_inches'] and pd.notnull(row[dim]) else row[dim],
            axis=1
        )

    df_processed.drop(columns=['cleaned_dimensions', 'contains_inches', dimension_column], inplace=True)

    return df_processed


def convert_to_gb(value):
    """Converte le dimensioni della memoria in GB"""
    if pd.isnull(value):
        return None

    match = re.search(r'(\d+(?:\.\d+)?)\s*(GB|MB|KB)?', str(value), re.IGNORECASE)
    if not match:
        return value

    size, unit = match.groups()
    size = float(size)

    if unit is None or unit.upper() == 'GB':
        gb_size = size
    elif unit.upper() == 'MB':
        gb_size = size / 1024
    elif unit.upper() == 'KB':
        gb_size = size / (1024 * 1024)
    else:
        return size

    return int(round(gb_size))


def extract_ram_from_title(title, old_ram):
    pattern = r'(?i)(?:^|\b)(4|8|6|12|16|24|32|64|96|128)\s*(?:GB|G)\s+(DDR[1-5]|RAM|LPDDR[1-5])(?:\b|$)'
    match = re.search(pattern, title)
    if match:
        ram = int(match.group(1))
        if ram <= 128:
            return ram
    return old_ram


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


def extract_harddrive_from_title(title, current_harddisk):
    """Estrae la capacità del disco rigido dal titolo"""
    matches = re.findall(r"((128|256|512)\s*GB|(1|2|3|4)\s*TB)", title, re.IGNORECASE)

    if matches:
        capacities = [match[0].replace(" ", "") for match in matches]
        return "+".join(capacities).strip()

    return current_harddisk.replace(" ", "").upper() if isinstance(current_harddisk, str) else current_harddisk


def extract_gpu_from_title(title, current_gpu_model):
    """
    Estrae e standardizza il modello di GPU dal titolo.

    Args:
        title: Stringa contenente il titolo da cui estrarre il modello GPU
        current_gpu_model: Modello GPU corrente da usare come fallback

    Returns:
        Stringa contenente il modello GPU standardizzato
    """
    gpu_patterns = [
        r"(GTX|RTX|MX|GT)\s*\d{2,4}(\s*Ti|\s*Super|\s*Mobile)?[A-Z]?(\s*\((\d+)\s*GB\))?",
        r"(Quadro\s*[A-Z]*\d{3,4})",
        r"(Radeon\s*(RX|Pro|Vega)\s*\d{3,4}(\s*M|Mobile|XT)?)",

    ]

    full_pattern = "|".join(gpu_patterns)
    match = re.search(full_pattern, title, flags=re.IGNORECASE)

    if match:
        # Estrazione base del modello GPU
        gpu_model = match.group(0).strip().upper()

        # Rimozione parentesi e standardizzazione spazi
        gpu_model = re.sub(r'[()]', '', gpu_model)
        gpu_model = re.sub(r'\s+', '-', gpu_model)

        # Standardizza i prefissi GTX/RTX
        gpu_model = re.sub(r'(GTX|RTX)(?!-)', r'\1-', gpu_model)

        # Standardizza il suffisso TI
        gpu_model = re.sub(r'TI(?!-)|-TI', '-TI', gpu_model)
        gpu_model = gpu_model.lower()
        if gpu_model.__contains__("rtx") or gpu_model.__contains__("gtx") or gpu_model.__contains__(
                "mx") or gpu_model.__contains__("gt") or gpu_model.__contains__("quadro") or gpu_model.__contains__(
            "geforce"):
            return "NVIDIA-" + gpu_model
        return gpu_model

    return current_gpu_model


def clean_hard_drive(value):
    """Pulisce la descrizione del disco rigido"""
    value = re.sub(
        r'-hdd|-ssd|hdd|ssd|sshd|emmc|nvme|sata|flashmemory|serialata600|embeddedmultimediacard|hybrid_drive|iii|serialata|hybriddrive|hybrid|5400rpmharddrive',
        '', value, flags=re.IGNORECASE)
    value = re.sub(r'1024gb|1000gb', '1tb', value, flags=re.IGNORECASE)
    return value


def extract_os_from_title(title, current_os):
    """Estrae il sistema operativo dal titolo"""
    os_pattern = r"(?i)\b(Windows \d{2}|MacOS|OS X|Chrome OS|Linux|Ubuntu|FreeDOS|DOS|Android|iOS|Win \d{2}S|Win \d{2}|Mac OS|OSX|ChromeOS|Win\d{2})\b"
    if not isinstance(title, str) or not isinstance(current_os, str):
        return current_os

    match = re.search(os_pattern, title, re.IGNORECASE)

    if match:
        os = match.group(0).strip().upper().replace(" ", "")
        return os
    else:
        return current_os


if __name__ == '__main__':
    print(extract_ram_from_title(
        'NewLenovo ThinkPad P17 Gen 2 Mobile Workstation Laptop, 17.3" 4K UHD IPS Non-Touch 500nits, Intel Xeon W-11855M, 128GB RAM 4TB SSD, RTX A4000 8GB, Win11 Pro Webcam Fingerprint Thunderbolt',
        "2gb"
    ))
