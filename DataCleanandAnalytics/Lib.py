import pandas as pd
import numpy as np
import re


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
    # Regex aggiornata per catturare varianti di CPU
    match = re.search(
    r"(AMD\s*(Ryzen|Athlon|Turion|Sempron|Opteron|A4|A6|A8|A10|A12|Threadripper|Epyc) ?\s*\d+\s*\d{4}[UHX]?|"
    r"Intel\s*(Core|Pentium|Celeron|Xeon|Atom|Evo)?\s*i?[3579][- ]?\d{3,4}[A-Z]?|"
    r"Intel\s*(i[3579][- ]?\d{3,4}[A-Z]?|N\d{4}|m[3579]-\d{4}[A-Z]?)|"
    r"(Celeron|Pentium|Xeon|Athlon|Core|Ryzen|Threadripper)\s*\d+\s*\d{4}[A-Z]?|"
    r"i[3579][- ]?\d{4}[A-Z]?|"
    r"Ryzen\s*\d+\s*\d{4}[UHX]?|"
    r"Celeron\s*\d{4}[A-Z]?|"
    r"Celeron\s*N\d{4}|"
    r"Intel Core m\d|"
    r"M[1-9Y](\s*Pro|\s*Max|Ultra)?|"
    r"Intel\s*Pentium\s*Silver\s*N\d{4}|"
    r"(Snapdragon\s*\d+(cx|Gen)?\s*\d?|Exynos\s*\d+|Kompanio\s*\d+))"
    ,
        title,
        flags=re.IGNORECASE  # Ignora maiuscole/minuscole
    )

    if match:
        # Controllo specifico per processori Apple M1/M2
        if re.search(r"M[1-9Y](\s*Pro|\s*Max|Ultra)?", match.group(0), flags=re.IGNORECASE):
            if brand.lower() == "apple":
                return match.group(0).upper().replace(" ", "")
            else:
                return current_cpu_model

        # Normalizzazione per evitare spazi e maiuscole
        cpu_model = match.group(0).strip().upper().replace(" ", "")
        return cpu_model
    else:
        return current_cpu_model


def extract_harddrive_from_title(title, current_harddisk):
    # Regex to capture specific capacities in GB or TB and the type of disk
    matches = re.findall(
        r"((128|256|512)\s*GB|(1|2|3|4)\s*TB)\s*(SSD|HDD|SSHD|eMMC|NVMe)?",
        title,
        re.IGNORECASE
    )

    # If matches are found, format the results
    if matches:
        drives = []
        for match in matches:
            size = match[0].replace(" ", "")  # Remove spaces in "256 GB" to get "256GB"
            disk_type = match[3].upper() if match[3] else ""
            if disk_type:
                drives.append(f"{size}-{disk_type}")
            else:
                drives.append(size)  # Only the capacity if no disk type is found

        return "+".join(drives).strip()  # Join multiple drives with '+'

    # Return current_harddisk if no match is found
    return current_harddisk.replace(" ", "-").upper() if isinstance(current_harddisk, str) else current_harddisk




def extract_gpu_from_title(title, current_gpu_model, brand):
    # Comprehensive GPU patterns with more inclusive matching
    gpu_patterns = [
        # NVIDIA GPUs with comprehensive matching
        r"(NVIDIA\s*)?(GeForce\s*)?(GTX|RTX|MX|GT)\s*\d{2,4}(\s*Ti|\s*Super|\s*Mobile)?[A-Z]?(\s*\((\d+)\s*GB\))?",
        r"(Quadro\s*[A-Z]*\d{3,4}(\s*\((\d+)\s*GB\))?)",

        # AMD GPUs
        r"(AMD\s*)?(Radeon|RX|R[579])\s*\d{3,4}(\s*Ti|\s*Super|\s*Mobile)?[A-Z]?(\s*\((\d+)\s*GB\))?",

        # Intel GPUs
        r"(Intel\s*)?(Iris\s*Xe|UHD|HD|Arc)\s*Graphics?(\s*\d{3,4})?[A-Z]?(\s*\((\d+)\s*GB\))?",

        # Apple GPUs
        r"(Apple\s*)(M[12]\s*(Pro|Max)?)\s*Graphics?",

        # Additional specific variations
        r"(GeForce\s*GT|Radeon\s*Pro|Iris\s*Plus|Arc\s*Pro)",
        r"(Radeon\s*VII)",

        # Catch-all for GPU names with memory specification
        r"\b(GTX|RTX|MX|Radeon|RX)\s*\d{2,4}[A-Z]?\s*\(\d+\s*GB\)"
    ]

    # Combine all patterns with OR
    full_pattern = "|".join(gpu_patterns)

    # Case-insensitive search
    match = re.search(full_pattern, title, flags=re.IGNORECASE)

    if match:
        # Normalize by removing extra spaces, converting to uppercase, and replacing spaces with hyphens
        gpu_model = re.sub(r'\s+', '-', match.group(0).strip().upper())

        # Remove any standalone brackets
        gpu_model = re.sub(r'\(|\)', '', gpu_model)

        # Optional: Brand filtering
        if brand:
            brand_patterns = {
                'NVIDIA': r'^(NVIDIA|GEFORCE|GTX|RTX|QUADRO|MX|GT|TITAN|TESLA)',
                'AMD': r'^(AMD|RADEON|RX|R\d)',
                'INTEL': r'^(INTEL|IRIS|UHD|HD|ARC)',
                'APPLE': r'^(APPLE|M\d)'
            }

            if brand.upper() in brand_patterns:
                if not re.match(brand_patterns[brand.upper()], gpu_model):
                    return current_gpu_model

        return gpu_model

    # Return current GPU model if no match found
    return current_gpu_model


