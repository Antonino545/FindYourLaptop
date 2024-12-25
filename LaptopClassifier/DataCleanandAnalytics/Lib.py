import numpy as np
import pandas as pd


def process_laptop_dimensions(df, dimension_column='Product Dimensions'):
    """
    Process laptop dimension strings into separate numeric columns for length, width, and height.
    Converts measurements from inches to centimeters only if specified in inches.

    Parameters:
    df (pandas.DataFrame): DataFrame containing laptop information
    dimension_column (str): Name of the column containing dimension strings

    Returns:
    pandas.DataFrame: DataFrame with processed dimension columns
    """
    # Create a copy of the DataFrame to avoid SettingWithCopyWarning
    df_processed = df.copy()

    def clean_dimension_string(dim_str):
        """Clean dimension string and standardize format"""
        if pd.isna(dim_str):
            return None

        # Remove common terms and characters, keep track if 'inches' was mentioned
        contains_inches = bool(re.search(r'inches|inch|"', dim_str, flags=re.IGNORECASE))
        cleaned = str(dim_str).lower()
        cleaned = re.sub(r'inches|"|\binch(es)?\b|[whd]', '', cleaned, flags=re.IGNORECASE)

        # Standardize delimiter to 'x'
        cleaned = re.sub(r'\s*[×*]\s*', ' x ', cleaned)

        return cleaned.strip(), contains_inches

    def extract_measurements(dim_str):
        """Extract numeric measurements from cleaned dimension string"""
        if pd.isna(dim_str):
            return [np.nan, np.nan, np.nan]

        # Split on 'x' and extract numeric values
        try:
            parts = dim_str.split('x')
            if len(parts) != 3:
                return [np.nan, np.nan, np.nan]

            measurements = []
            for part in parts:
                # Extract numeric value (handles both integer and decimal)
                match = re.search(r'(\d+\.?\d*)', part.strip())
                if match:
                    measurements.append(float(match.group(1)))
                else:
                    measurements.append(np.nan)

            return measurements
        except:
            return [np.nan, np.nan, np.nan]

    # Clean dimension strings and check for inches
    df_processed[['cleaned_dimensions', 'contains_inches']] = df_processed[dimension_column].apply(
        lambda x: pd.Series(clean_dimension_string(x))
    )

    # Extract and convert measurements
    dimensions = df_processed['cleaned_dimensions'].apply(extract_measurements)

    # Create separate columns for each dimension
    for i, dim in enumerate(['Length', 'Width', 'Height']):
        df_processed[dim] = dimensions.apply(lambda x: x[i] if pd.notnull(x[i]) else np.nan)

        # Convert to centimeters if the original dimension contained 'inches'
        df_processed[dim] = df_processed.apply(
            lambda row: row[dim] * 2.54 if row['contains_inches'] and pd.notnull(row[dim]) else row[dim],
            axis=1
        )

    # Drop intermediate columns
    df_processed = df_processed.drop(columns=['cleaned_dimensions', 'contains_inches', dimension_column])

    return df_processed


def convert_to_gb(value):
    # Ignora i valori nulli
    if pd.isnull(value):
        return None

    # Estrai la parte numerica e l'unità
    match = re.search(r'(\d+(?:\.\d+)?)\s*(GB|MB|KB)?', str(value), re.IGNORECASE)
    if not match:
        return value  # Ritorna il valore originale se non trova un match

    size, unit = match.groups()
    size = float(size)  # Converte la parte numerica in float

    # Conversione in GB
    if unit is None or unit.upper() == 'GB':
        gb_size = size
    elif unit.upper() == 'MB' or unit.upper() == 'mb':
        gb_size = size / 1024  # Conversione MB -> GB
    elif unit.upper() == 'KB':
        gb_size = size / (1024 * 1024)  # Conversione KB -> GB
    else:
        return size  # Ritorna il valore originale se l'unità non è riconosciuta

    return int(round(gb_size))  # Converti in intero


def extract_ram_from_title(title):
    # Pattern per "32GB RAM" o "32 GB RAM"
    pattern1 = r'(\d+)\s*(?:GB)?\s*RAM'
    # Pattern per "32GB 3200" o "32GB 3200 RAM"
    pattern2 = r'(\d+)\s*GB\s+\d+'

    # Prova prima pattern1
    match = re.search(pattern1, title, re.IGNORECASE)
    if match:
        ram = int(match.group(1))
        if ram <= 128:  # verifica limite massimo
            return ram

    # Se non trova o il valore è troppo alto, prova pattern2
    match = re.search(pattern2, title, re.IGNORECASE)
    if match:
        ram = int(match.group(1))
        if ram <= 128:  # verifica limite massimo
            return ram

    return None


def extract_cpu_from_title(title, current_cpu_model, brand):
    pattern = (
        r"(Intel\s*(Core|Pentium|Celeron|Xeon|Atom|Evo)?\s*i?[3579][- ]?\d{3,4}[A-Z]?|"
        r"Intel\s*(Core\s*)?(i[3579][- ]?\d{3,4}[A-Z]?|N\d{4}|m[3579]-\d{4}[A-Z]?)|"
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
        r"AMD A(10|12|13|14|8|9|6|4|2|1)|"
        r"Kompanio\s*\d+)"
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
    # Regex to capture specific capacities in GB or TB without disk type
    matches = re.findall(
        r"((128|256|512)\s*GB|(1|2|3|4)\s*TB)",
        title,
        re.IGNORECASE
    )

    # If matches are found, format the results
    if matches:
        capacities = []
        for match in matches:
            size = match[0].replace(" ", "")  # Remove spaces to get "256GB" or "1TB"
            capacities.append(size)

        return "+".join(capacities).strip()  # Join multiple capacities with '+'

    # Return current_harddisk if no match is found
    return current_harddisk.replace(" ", "").upper() if isinstance(current_harddisk, str) else current_harddisk


import re


def extract_gpu_from_title(title, current_gpu_model):
    # Comprehensive patterns for dedicated GPUs
    gpu_patterns = [
        # NVIDIA GPUs with detailed matching
        r"(NVIDIA\s*)?(GeForce\s*)?(GTX|RTX|MX|GT)\s*\d{2,4}(\s*Ti|\s*Super|\s*Mobile)?[A-Z]?(\s*\((\d+)\s*GB\))?",
        r"(Quadro\s*[A-Z]*\d{3,4}(\s*\((\d+)\s*GB\))?)",
        r"(AMD\s*)?(Radeon|RX|R[579])\s*\d{3,4}(\s*Ti|\s*Super|\s*Mobile)?[A-Z]?(\s*\((\d+)\s*GB\))?"
        r"(Radeon\s*VII|GeForce\s*GT|Radeon\s*Pro|Arc\s*Pro|Tesla|TITAN)"
    ]

    # Combine all patterns with OR
    full_pattern = "|".join(gpu_patterns)

    # Case-insensitive search
    match = re.search(full_pattern, title, flags=re.IGNORECASE)

    if match:
        # Normalize the GPU name
        gpu_model = re.sub(r'\s+', '-', match.group(0).strip().upper())
        gpu_model = re.sub(r'[()]', '', gpu_model)  # Remove standalone brackets
        return gpu_model

    # Return current GPU model if no match found
    return current_gpu_model


def clean_hard_drive(value):
    # Usare espressioni regolari per rimuovere parole specifiche e formati
    value = re.sub(
        r'-hdd|-ssd|hdd|ssd|sshd|emmc|nvme|sata|flashmemory|serialata600|embeddedmultimediacard|hybrid_drive|iii|serialata|hybriddrive|hybrid|5400rpmharddrive',
        '', value, flags=re.IGNORECASE)
    value = re.sub(r'1024gb|1000gb', '1tb', value, flags=re.IGNORECASE)
    return value


def extract_os_from_title(title, current_os):
    # Pattern per estrarre il sistema operativo
    os_pattern = r"(?i)\b(Windows \d{2}|MacOS|OS X|Chrome OS|Linux|Ubuntu|FreeDOS|DOS|Android|iOS|Win \d{2}S|Win \d{2}|Mac OS|OSX|ChromeOS|Win\d{2})\b"
    if not isinstance(title, str) or not isinstance(current_os, str):
        return current_os  # Ritorna il sistema operativo corrente se i parametri non sono stringhe

    match = re.search(os_pattern, title, re.IGNORECASE)

    if match:
        # Normalizzazione del sistema operativo
        os = match.group(0).strip().upper().replace(" ", "")
        return os
    else:
        return current_os


if __name__ == '__main__':
    print(extract_cpu_from_title(
        'Lenovo 130-15AST 15.6" Laptop AMD A9-Series, 8GB DDR4 RAM, 128GB SSD, Wi-Fi, HDMI, Bluetooth, Windows 10, Black',
        'Intel Core i7-10750H',
        'Lenovo'))
