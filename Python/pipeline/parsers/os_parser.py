"""
pipeline/parsers/os_parser.py
------------------------------
Standardize operating system strings matching notebook logic.
"""

import re
import pandas as pd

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
