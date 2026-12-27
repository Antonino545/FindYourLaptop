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
        s.str.contains('chrome|chome', na=False),
        s.str.contains(r'(win|wnd|wim|wid|wdw|dos|operating)', regex=True, na=False),
        s.str.contains('mac|apple|sierra|catalina', na=False),
        s.str.contains('linux|ubuntu', na=False),
        s.str.contains('android', na=False),
        s.str.contains('ios', na=False)
    ]
    choices = ['chrome-os', 'windows', 'mac-os', 'linux', 'android', 'ios']
    res_os = np.select(conditions, choices, default='unknown-os')

    # Non-Apple mac-os check
    brand_lower = brand_series.astype(str).str.lower().str.strip()
    # if s == 'mac-os' and 'apple' not in brand_str: s = 'unknown-os'
    # Note: the condition 's == mac-os' is based on the RESULT of the family check.
    res_os_series = pd.Series(res_os, index=s.index)

    # The product name is more reliable than the seller-filled OS field
    title_lower = title_series.astype(str).str.lower()
    is_chromebook = title_lower.str.contains('chromebook') & ~title_lower.str.contains(r'(?:not|no|than)\s+(?:a\s+)?chromebook')
    is_macbook = title_lower.str.contains('macbook') & brand_series.astype(str).str.lower().str.contains('apple')
    res_os_series.loc[is_chromebook] = 'chrome-os'
    res_os_series.loc[is_macbook] = 'mac-os'
    mask_mac_non_apple = (res_os_series == 'mac-os') & (~brand_lower.str.contains('apple', na=False))
    res_os_series.loc[mask_mac_non_apple] = 'unknown-os'

    # Handle windows 7 filter: if is_old_win, return None
    res_os_series.loc[is_old_win] = np.nan

    return res_os_series


def parse_os(raw_os, title: str = "", brand: str = "") -> str | None:
    """
    Standardize a single OS string. Returns None for Windows 7 and older.
    """
    slug = parse_os_vectorized(pd.Series([raw_os]), pd.Series([title]), pd.Series([brand])).iloc[0]
    return None if pd.isna(slug) else slug
