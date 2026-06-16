"""
pipeline/parsers/cpu.py
------------------------
Parse raw CPU strings into compact lowercase slugs for storage,
and expand slugs back to display names for the UI.

Slug format (what gets stored in the DB / parquet):
    r5-3500u        AMD Ryzen 5 3500U
    i7-12700h       Intel Core i7-12700H
    apple-m2-pro    Apple M2 Pro
    a12             AMD A12
    r-series        AMD R-Series
"""

import re
import pandas as pd
import pandas as pd

# Optimized Apple Pattern to catch 'Apple M1', 'M2 Max', 'Apple M3 Ultra', etc.
APPLE_PATTERN = re.compile(r"(?:Apple\s*)?(M[1-9](?:\s*(?:Pro|Max|Ultra))?)", re.IGNORECASE)

PRIMARY_PATTERN = re.compile(
    r"(Intel\s*(Core|Pentium|Celeron|Xeon|Atom|Evo)?\s*i?[3579][- ]?\d{3,4}[A-Z]?|"
    r"(?:Celeron|Pentium|Xeon|Athlon|Core|Ryzen|Threadripper)\s*\d+[- ]?\d{4}[A-Z]?|"
    r"i[3579][- ]?\d{4}[A-Z]?|"
    r"Ryzen\s*\d+[- ]?\d{4}[UHX]?|"
    r"AMD[- \s]*FX[- ]?\d{4}|"
    r"AMD[- \s]*(?:Phenom|Sempron|Turion)\s*(?:II)?\s*[a-zA-Z0-9-]*|"
    r"AMD[- \s]*E[- ]?\d{3,4}|"
    r"Celeron\s*\d{4}[A-Z]?|"
    r"Celeron\s*N\d{4}|"
    r"Intel\s*Core\s*m\d|"
    r"PowerPC\s*G\d|"
    r"Snapdragon\s*\d+(?:cx|Gen)?\s*\d?|"
    r"Exynos\s*\d+|"
    r"PowerPC\s*G4|"
    r"AMD[- \s]*Athlon\s*(?:Gold|Silver)\s*\d{3,4}U|"
    r"Intel\s*Core\s*H\s*Series|"
    r"Intel\s*Pentium\s*Silver\s*N\d{4}|"
    r"AMD[- \s]?[RAEC][- \s]?Series|"  # Captures: AMD-R-Series, AMD-A-Series, amd-c-series
    r"AMD[- \s]?A\d{1,2}(?:[- \s]?Series)?|"  # Captures: AMDA6, AMD-A12, amda9-series
    r"A(?:10|12|13|14|8|9|6|4|2|1)[- ]?\d{3,4}[A-Z]?)",
    re.IGNORECASE
)

FALLBACK_PATTERN = re.compile(r"Intel\s*Core\s*i[579]\b", re.IGNORECASE)


import numpy as np

def parse_cpu_vectorized(raw_cpu_series: pd.Series, title_series: pd.Series, brand_series: pd.Series, year_series: pd.Series) -> pd.Series:
    """
    Vectorized version of parse_cpu.
    """
    # 1. Extraction
    v_extract = np.vectorize(extract_cpu_from_title, otypes=[str])
    extracted = pd.Series(v_extract(title_series, raw_cpu_series, brand_series, year_series), index=title_series.index)

    # 2. Cleaning (Fully Vectorized)
    s = extracted.astype(str).str.strip().str.lower()
    # Handle NaNs
    s = s.mask(s.isin(['nan', 'none', '']), np.nan)

    # s = re.sub(r'\s*\(.*$', '', s)
    s = s.str.replace(r'\s*\(.*$', '', regex=True)
    # Handle Intel Core Ultra
    s = s.str.replace(r'(?:intel\s*)?core\s*ultra\s*i?(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'IU\1-\2', regex=True)
    # Handle normal Intel Core
    s = s.str.replace(r'(?:intel\s*)?core\s*i?(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'I\1-\2', regex=True)
    s = s.str.replace(r'core-?i(3|5|7|9)', r'i\1', regex=True)

    # Apple M-series
    # The original code uses re.search and logic.
    # Let's use a helper for the a bit complex Apple extraction if regex is hard
    def clean_apple_m(val):
        if pd.isna(val): return val
        m = re.search(r'apple\s*(m[1-9])(?:\s*(pro|max|ultra))?', val, re.I)
        if not m:
            m = re.search(r'\b(m[1-9])(?:\s*(pro|max|ultra))?\b', val, re.I)
        if m:
            mnum = m.group(1).upper()
            suffix = m.group(2).title() if m.group(2) else ''
            return f"APPLE-{mnum}" + (f" {suffix}" if suffix else "")
        return val

    s = s.apply(clean_apple_m) # This is a scalar apply, but on a single series, it's faster than axis=1

    # AMD Ryzen
    s = s.str.replace(r'(?:amd\s*)?ryzen\s*(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'R\1-\2', regex=True)
    s = s.str.replace(r'(?:amd\s*)?fx-?(\d{4})', r'FX-\1', regex=True)
    s = s.str.replace(r'(?:amd[- \s]*)?a(\d{1,2})-?(\d{4}[a-zA-Z]*)', r'A\1-\2', regex=True)
    s = s.str.replace(r'amd[- \s]?(r|a|e|c)[- \s]?series', r'\1-series', regex=True)
    s = s.str.replace(r'amd[- \s]?a(\d{1,2})(?:[- \s]?series)?', r'A\1', regex=True)
    s = s.str.replace(r'(?:amd[- \s]*)?e-?(\d{3,4})', r'E-\1', regex=True)
    s = s.str.replace(r'(?:amd\s*)?athlon\s*gold\s*(\d+[a-zA-Z]*)', r'Athlon-Gold-\1', regex=True)
    s = s.str.replace(r'(?:amd\s*)?athlon\s*silver\s*(\d+[a-zA-Z]*)', r'Athlon-Silver-\1', regex=True)
    s = s.str.replace(r'(?:amd\s*)?athlon\s*(?:ii\s*)?(\d+[a-zA-Z]*)', r'Athlon-\1', regex=True)
    s = s.str.replace(r'celeron\s*-?\s*n?(\d+[a-zA-Z]*)', r'Celeron-N\1', regex=True)
    s = s.str.replace(r'pentium\s*silver\s*n?(\d+[a-zA-Z]*)', r'Pentium-Silver-N\1', regex=True)

    s = s.str.replace(r'[\(\),;:\s]+$', '', regex=True)
    s = s.str.replace(r'\s{2,}', ' ', regex=True).str.strip()
    s = s.str.replace(r'-+$', '', regex=True)
    s = s.str.replace(r'[-\s]+', '-', regex=True)
    s = s.str.upper()
    s = s.mask(s == 'NAN', np.nan)

    # Final refinements
    s = s.str.lower()
    s = s.str.replace(r'\bi([3579])(?:-family)?\b', r'i\1', regex=True)
    s = s.str.replace(r'intel-core-([3579])', r'i\1', regex=True)

    replacements = {
        r'pentium-pentium': 'pentium',
        r'celeron-celeron': 'celeron',
        r'intel-core-ultra-': 'iu',
        r'processore-': '',
        r'raptor-lake-': '',
        r'core-': '',
        r':': '',
    }
    for pattern, repl in replacements.items():
        s = s.str.replace(pattern, repl, regex=True)

    # Snapdragon
    s = s.mask(s.str.contains('snapdragon-x-plus', na=False), 'snapdragon-x-plus')
    s = s.mask(s.str.contains('snapdragon-8cx-gen3', na=False), 'snapdragon-8cx-gen3')
    s = s.mask(s.str.contains('snapdragon-8cx-gen2', na=False), 'snapdragon-8cx-gen2')

    s = s.str.strip().str.replace(r'-+$', '', regex=True)
    s = s.str.replace('inteli', 'i', regex=False)
    s = s.mask(s.str.contains('intel-mobile-cpu', na=False), 'Unknown')
    s = s.str.replace(' ', '-', regex=False)

    return s
def score_cpu_candidate(candidate):

    digit_count = sum(1 for c in candidate if c.isdigit())
    bonus = 1 if ('-' in candidate or ' ' in candidate) else 0
    length_bonus = len(candidate) / 10
    return digit_count + bonus + length_bonus


def extract_cpu_from_title(title, current_cpu_model, brand, year):
    if not isinstance(title, str):
        title = str(title)
    if not isinstance(brand, str):
        brand = str(brand)
    try:
        year = int(year)
    except:
        year = 0

    # Stronger Apple Catch: Check brand, or check if 'MacBook' or 'Mac' is in title
    is_apple_device = brand.lower() == "apple" or "macbook" in title.lower()
    if is_apple_device and year >= 2020:
        match_apple = APPLE_PATTERN.search(title)
        if match_apple:
            return match_apple.group(0).strip().upper().replace(" ", "")

    matches = list(PRIMARY_PATTERN.finditer(title))
    if matches:
        candidates = [m.group(0).strip() for m in matches]
        best_candidate = max(candidates, key=score_cpu_candidate)
        return best_candidate.upper().replace(" ", "")

    match_fallback = FALLBACK_PATTERN.search(title)
    if match_fallback:
        return match_fallback.group(0).strip().upper().replace(" ", "")

    return current_cpu_model


def clean_cpu_single(raw: str) -> str | None:
    if pd.isna(raw) or not str(raw).strip():
        return None
    s = str(raw).strip().lower()

    # Strip anything starting from an opening parenthesis
    s = re.sub(r'\s*\(.*$', '', s)

    # Handle Intel Core Ultra
    s = re.sub(r'(?:intel\s*)?core\s*ultra\s*i?(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'IU\1-\2', s)
    # Handle normal Intel Core i3/i5/i7/i9
    s = re.sub(r'(?:intel\s*)?core\s*i?(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'I\1-\2', s)
    s = re.sub(r'core-?i(3|5|7|9)', r'i\1', s)

    # Apple M-series
    m = re.search(r'apple\s*(m[1-9])(?:\s*(pro|max|ultra))?', s, re.I)
    if not m:
        # Fallback if just "m1 pro" without "apple"
        m = re.search(r'\b(m[1-9])(?:\s*(pro|max|ultra))?\b', s, re.I)

    if m:
        mnum = m.group(1).upper()
        suffix = m.group(2).title() if m.group(2) else ''
        return f"APPLE-{mnum}" + (f" {suffix}" if suffix else "")

    # AMD Ryzen
    s = re.sub(r'(?:amd\s*)?ryzen\s*(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'R\1-\2', s)

    # ... [Keep the rest of your AMD/Intel Regex substitutions exactly the same] ...

    # AMD FX
    s = re.sub(r'(?:amd\s*)?fx-?(\d{4})', r'FX-\1', s)
    s = re.sub(r'(?:amd[- \s]*)?a(\d{1,2})-?(\d{4}[a-zA-Z]*)', r'A\1-\2', s)
    s = re.sub(r'amd[- \s]?(r|a|e|c)[- \s]?series', r'\1-series', s)
    s = re.sub(r'amd[- \s]?a(\d{1,2})(?:[- \s]?series)?', r'A\1', s)
    s = re.sub(r'(?:amd[- \s]*)?e-?(\d{3,4})', r'E-\1', s)
    s = re.sub(r'(?:amd\s*)?athlon\s*gold\s*(\d+[a-zA-Z]*)', r'Athlon-Gold-\1', s)
    s = re.sub(r'(?:amd\s*)?athlon\s*silver\s*(\d+[a-zA-Z]*)', r'Athlon-Silver-\1', s)
    s = re.sub(r'(?:amd\s*)?athlon\s*(?:ii\s*)?(\d+[a-zA-Z]*)', r'Athlon-\1', s)
    s = re.sub(r'celeron\s*-?\s*n?(\d+[a-zA-Z]*)', r'Celeron-N\1', s)
    s = re.sub(r'pentium\s*silver\s*n?(\d+[a-zA-Z]*)', r'Pentium-Silver-N\1', s)

    # Remove unwanted characters
    s = re.sub(r'[\(\),;:\s]+$', '', s)
    s = re.sub(r'\s{2,}', ' ', s).strip()
    s = re.sub(r'-+$', '', s)

    # Standardize dashes
    s = re.sub(r'[-\s]+', '-', s)
    s = s.upper()

    return s if s != 'NAN' else None


def parse_cpu(raw_cpu, title: str = "", brand: str = "Unknown", year: int = 0) -> str | None:
    """
    Parse a raw CPU value into a compact slug for storage.
    """
    extracted = extract_cpu_from_title(title, raw_cpu, brand, year)
    cleaned = clean_cpu_single(extracted)
    if not cleaned:
        return None

    cpu_val = cleaned.lower()

    # Apply unified regex for Intel i-series variations
    cpu_val = re.sub(r'\bi([3579])(?:-family)?\b', r'i\1', cpu_val)
    cpu_val = re.sub(r'intel-core-([3579])', r'i\1', cpu_val)

    replacements = {
        r'pentium-pentium': 'pentium',
        r'celeron-celeron': 'celeron',
        r'intel-core-ultra-': 'iu',
        r'processore-': '',
        r'raptor-lake-': '',
        r'core-': '',
        r':': '',
    }

    for pattern, repl in replacements.items():
        cpu_val = re.sub(pattern, repl, cpu_val)

    if 'snapdragon-x-plus' in cpu_val:
        cpu_val = 'snapdragon-x-plus'
    elif 'snapdragon-8cx-gen3' in cpu_val:
        cpu_val = 'snapdragon-8cx-gen3'
    elif 'snapdragon-8cx-gen2' in cpu_val:
        cpu_val = 'snapdragon-8cx-gen2'

    cpu_val = cpu_val.strip()
    cpu_val = re.sub(r'-+$', '', cpu_val)

    if cpu_val.startswith('inteli'):
        cpu_val = cpu_val.replace('inteli', 'i')
    if cpu_val.__str__().lower().__contains__('intel-mobile-cpu'):
        cpu_val = "Unknown"
    cpu_val=cpu_val.replace(' ', '-')
    return cpu_val if cpu_val else None


def expand_cpu_for_display(slug: str) -> str:
    """
    Convert a stored CPU slug back to a human-readable display name.
    """
    if not slug or str(slug).lower() in ("nan", "none", "", "unknown"):
        return "Unknown CPU"

    s = str(slug).lower().strip()

    # Intel Core Ultra (iu7-165h)
    m = re.match(r"^iu([3579])-?(\w+)$", s)
    if m:
        return f"Intel Core Ultra {m.group(1)} {m.group(2).upper()}"

    # Intel Core (i7-12700h)
    m = re.match(r"^i([3579])-?(\w+)$", s)
    if m:
        return f"Intel Core i{m.group(1)}-{m.group(2).upper()}"

    # Intel Core simple (i7)
    m = re.match(r"^i([3579])$", s)
    if m:
        return f"Intel Core i{m.group(1)}"

    # AMD Ryzen (r5-3500u)
    m = re.match(r"^r([3579])-?(\w+)$", s)
    if m:
        return f"AMD Ryzen {m.group(1)} {m.group(2).upper()}"

    # AMD Ryzen simple (r7)
    m = re.match(r"^r([3579])$", s)
    if m:
        return f"AMD Ryzen {m.group(1)}"

    # AMD FX Series
    m = re.match(r"^fx-?(\d+)$", s)
    if m:
        return f"AMD FX-{m.group(1)}"

    # AMD E-Series specific model
    m = re.match(r"^e-?(\d{3,4})$", s)
    if m:
        return f"AMD E-Series E-{m.group(1)}"

    # AMD Generic Series (r-series, a-series, c-series, e-series)
    m = re.match(r"^(r|a|c|e)-series$", s)
    if m:
        return f"AMD {m.group(1).upper()}-Series"

    # AMD A-series generic base (a6, a12, a4)
    m = re.match(r"^a(\d{1,2})$", s)
    if m:
        return f"AMD A{m.group(1)}"

    # AMD A-series with 4 digit model (a6-9220)
    m = re.match(r"^a(\d{1,2})-?(\w+)?$", s)
    if m:
        model = f"-{m.group(2).upper()}" if m.group(2) else ""
        return f"AMD A{m.group(1)}{model}"

    # Apple M (apple-m2-pro, apple-m1)
    m = re.match(r"^apple-m(\d+)(?:-(pro|max|ultra))?$", s)
    if m:
        suffix = f" {m.group(2).title()}" if m.group(2) else ""
        return f"Apple M{m.group(1)}{suffix}"

    # Intel Xeon
    m = re.match(r"^xeon-?(\w+)?$", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"Intel Xeon {model}".strip()

    # Intel Celeron
    m = re.match(r"^celeron-?(\w+)?$", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"Intel Celeron {model}".strip()

    # Intel Pentium
    m = re.match(r"^pentium-?(\w+)?$", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"Intel Pentium {model}".strip()

    # AMD Athlon
    m = re.match(r"^athlon-?(\w+)?$", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"AMD Athlon {model}".strip()

    return slug.replace("-", " ").title()

# ==========================================
# NEW: Apple Silicon GPU handling
# ==========================================

