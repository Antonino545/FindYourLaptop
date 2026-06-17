"""
pipeline/parsers/os_parser.py
------------------------------
Standardize operating system strings matching notebook logic.
"""

import re
import pandas as pd
import pandas as pd

def parse_os_vectorized(raw_os_series: pd.Series, title_series: pd.Series, brand_series: pd.Series) -> pd.Series:
    """
    Vectorized version of parse_os.
    """
    # 1. Extraction logic
    os_pattern = r"(?i)\b(Windows \d{2}|MacOS|OS X|Chrome OS|Linux|Ubuntu|FreeDOS|DOS|Android|iOS|Win \d{2}S|Win \d{2}|Mac OS|OSX|ChromeOS|Win\d{2})\b"

    # Initial choice between raw_os and title extraction
    # If raw_os is null/empty, use title extraction
    raw_os_clean = raw_os_series.astype(str).str.strip().str.lower()
    is_empty_raw = raw_os_clean.isin(("", "nan", "none", "null")) | raw_os_series.isna()

    # For those that are NOT empty, the original code uses extract_os_from_title(title, raw_os)
    # which returns the match from title if it exists, otherwise raw_os.

    # Extract from title for all
    title_matches = title_series.astype(str).str.extract(os_pattern, expand=False).str.upper().str.replace(" ", "")

    # The logic in parse_os:
    # if raw is empty -> extracted = extract(title, "")
    # else -> extracted = extract(title, raw)
    # and extract(title, current) -> if match in title return match else current.

    extracted = title_matches.fillna(raw_os_series)
    extracted = extracted.fillna("")

    # 2. Cleaning
    s = extracted.astype(str).str.lower().str.strip()
    s = s.str.replace('sistema operativo ', '', regex=False)
    s = s.str.replace(r'[ _]', '-', regex=True)
    s = s.str.replace('microsoft-', '', regex=False)
    s = s.str.replace('apple-mac-os', 'mac-os', regex=False)
    s = s.str.replace(r'win[-\s]?10', 'windows-10', regex=True)
    s = s.str.replace('w10', 'windows-10', regex=False)
    s = s.str.replace('win11', 'windows-11', regex=False)
    s = s.str.replace(r'windows,[-\s]?windows-11', 'windows-11', regex=True)
    s = s.str.replace('genuine-', '', regex=False)
    s = s.str.replace('w8.1', 'windows-8.1', regex=False)
    s = s.str.replace(r'[^\w\.-]', '', regex=True)

    # Filter windows 7 or inferior
    win_old_pattern = r'(?i)(win|windows)[-\s]?(7|vista|xp|2000|98|95)\b'
    is_old_win = s.str.contains(win_old_pattern, regex=True, na=False)

    # Family categorization
    import numpy as np
    conditions = [
        s.str.contains(r'(win|wnd|wim|wid|wdw|dos|operating)', regex=True, na=False),
        s.str.contains('chrome|chome', na=False),
        s.str.contains('mac|apple|sierra|catalina', na=False),
        s.str.contains('linux|ubuntu', na=False),
        s.str.contains('android', na=False),
        s.str.contains('ios', na=False)
    ]
    choices = ['windows', 'chrome-os', 'mac-os', 'linux', 'android', 'ios']
    res_os = np.select(conditions, choices, default='unknown-os')

    # Non-Apple mac-os check
    brand_lower = brand_series.astype(str).str.lower().str.strip()
    # if s == 'mac-os' and 'apple' not in brand_str: s = 'unknown-os'
    # Note: the condition 's == mac-os' is based on the RESULT of the family check.
    res_os_series = pd.Series(res_os, index=s.index)
    mask_mac_non_apple = (res_os_series == 'mac-os') & (~brand_lower.str.contains('apple', na=False))
    res_os_series.loc[mask_mac_non_apple] = 'unknown-os'

    # Handle windows 7 filter: if is_old_win, return None
    res_os_series.loc[is_old_win] = np.nan

    return res_os_series

def extract_os_from_title(title, current_os):

    os_pattern = r"(?i)\b(Windows \d{2}|MacOS|OS X|Chrome OS|Linux|Ubuntu|FreeDOS|DOS|Android|iOS|Win \d{2}S|Win \d{2}|Mac OS|OSX|ChromeOS|Win\d{2})\b"
    if not isinstance(title, str) or not isinstance(current_os, str):
        return current_os

    match = re.search(os_pattern, title, re.IGNORECASE)

    if match:
        os_val = match.group(0).strip().upper().replace(" ", "")
        return os_val
    else:
        return current_os


def parse_os(raw_os, title: str = "", brand: str = "") -> str | None:
    """
    Standardize the OS string using exact notebook cleaning rules.
    """
    if pd.isnull(raw_os) or str(raw_os).lower() in ("nan", "none", ""):
        extracted = extract_os_from_title(title, "")
    else:
        extracted = extract_os_from_title(title, str(raw_os))

    if pd.isnull(extracted) or str(extracted).lower() in ("nan", "none", ""):
        return None

    s = str(extracted).lower().strip()
    
    # Notebook initial normalizations (cell 7 and 8)
    s = s.replace('sistema operativo ', '')
    s = re.sub(r'[ _]', '-', s)
    s = s.replace('microsoft-', '')
    s = s.replace('apple-mac-os', 'mac-os')
    s = re.sub(r'win[-\s]?10', 'windows-10', s)
    s = s.replace('w10', 'windows-10')
    s = s.replace('win11', 'windows-11')
    s = re.sub(r'windows,[-\s]?windows-11', 'windows-11', s)
    s = s.replace('genuine-', '')
    s = s.replace('w8.1', 'windows-8.1')
    
    # Clean up non-alphanumeric characters except hyphens and dots
    s = re.sub(r'[^\w\.-]', '', s)
    
    # Check for windows 7 or inferior filter
    win_old_pattern = r'(?i)(?:win|windows)[-\s]?(?:7|vista|xp|2000|98|95)\b'
    if re.search(win_old_pattern, s):
        return None

    # Check broad OS families and clean typos
    if re.search(r'(win|wnd|wim|wid|wdw|dos|operating)', s):
        s = 'windows'
    elif 'chrome' in s or 'chome' in s:
        s = 'chrome-os'
    elif 'mac' in s or 'apple' in s or 'sierra' in s or 'catalina' in s:
        s = 'mac-os'
    elif 'linux' in s or 'ubuntu' in s:
        s = 'linux'
    elif 'android' in s:
        s = 'android'
    elif 'ios' in s:
        s = 'ios'
    else:
        s = 'unknown-os'
        
    # Non-Apple mac-os check
    brand_str = str(brand).strip().lower() if brand else ""
    if s == 'mac-os' and 'apple' not in brand_str:
        s = 'unknown-os'
        
    return s if s else None
