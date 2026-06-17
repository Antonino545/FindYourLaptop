"""
pipeline/parsers/storage.py
----------------------------
Parse and normalize laptop storage from product titles and raw fields.
"""

import re
import pandas as pd
import pandas as pd

import numpy as np

def parse_storage_vectorized(title_series: pd.Series, raw_storage_series: pd.Series, ram_gb_series: pd.Series) -> pd.Series:
    """
    Vectorized wrapper for parse_storage.
    """
    v_parse = np.vectorize(parse_storage)
    return pd.Series(v_parse(title_series, raw_storage_series, ram_gb_series), index=title_series.index)

def clean_storage_value(storage_str, ram_gb) -> str | None:

    if pd.isnull(storage_str) or not str(storage_str).strip():
        return None
        
    s = str(storage_str).lower().strip()
    
    # 1. Find all matches of (\d+)\s*(gb|tb)
    matches = re.findall(r'(\d+(?:\.\d+)?)\s*(gb|tb)', s)
    if not matches:
        return None
        
    cleaned_parts = []
    
    # Standard laptop storage sizes
    _VALID_GB_SIZES = {16, 32, 64, 120, 128, 240, 250, 256, 320, 480, 500, 512, 960, 1000, 1024, 2000, 2048, 3000, 4000}
    _VALID_TB_SIZES = {1, 2, 3, 4, 8}
    
    # Check if there is any large storage component (>= 120GB or any TB)
    has_large_storage = False
    for num_str, unit in matches:
        num = float(num_str)
        num_int = int(round(num))
        if (unit == 'tb' and num_int in _VALID_TB_SIZES) or (unit == 'gb' and num_int >= 120 and num_int in _VALID_GB_SIZES):
            has_large_storage = True
            break
            
    # Keywords that suggest a component is RAM
    ram_keywords = r'(lpddr|ddr(?!ive)|sdram|\bram\b|onboard|mt/s|mhz|ingebouwd|built-in)'
    
    for num_str, unit in matches:
        num = float(num_str)
        num_int = int(round(num))
        
        # Filter out invalid sizes (like 5gb/s port speeds)
        if unit == 'gb' and num_int not in _VALID_GB_SIZES:
            continue
        if unit == 'tb' and num_int not in _VALID_TB_SIZES:
            continue
            
        # Determine if this match is RAM
        is_ram = False
        
        # Rule A: If it matches the parsed RAM size
        if ram_gb and num_int == int(ram_gb):
            is_ram = True
            
        # Rule B: If the context around the match contains RAM keywords
        match_pos = s.find(f"{num_str}{unit}")
        if match_pos == -1:
            match_pos = s.find(f"{num_str} {unit}")
        if match_pos != -1:
            context = s[match_pos:match_pos + 40]
            if re.search(ram_keywords, context):
                is_ram = True
                
        # Rule C: If there is a large storage component, filter out standard RAM sizes (<= 64GB)
        if has_large_storage and unit == 'gb' and num_int in [2, 4, 8, 12, 16, 24, 32, 48, 64] and not is_ram:
            is_ram = True
            
        if is_ram:
            continue
            
        # Standardize units and values
        val_str = f"{num_int}{unit}"
        if val_str == "1000gb" or val_str == "1024gb":
            val_str = "1tb"
        elif val_str == "2000gb" or val_str == "2048gb":
            val_str = "2tb"
        elif val_str == "3000gb":
            val_str = "3tb"
        elif val_str == "4000gb":
            val_str = "4tb"
            
        if val_str not in cleaned_parts:
            cleaned_parts.append(val_str)
            
    if not cleaned_parts:
        # Failsafe
        sorted_matches = sorted(matches, key=lambda x: (x[1] == 'tb', float(x[0])), reverse=True)
        for num_str, unit in sorted_matches:
            num_int = int(round(float(num_str)))
            if (unit == 'gb' and num_int in _VALID_GB_SIZES) or (unit == 'tb' and num_int in _VALID_TB_SIZES):
                val_str = f"{num_int}{unit}"
                if val_str == "1000gb" or val_str == "1024gb":
                    val_str = "1tb"
                return val_str
        return None
        
    return '+'.join(cleaned_parts)

def parse_storage(title, raw_storage=None, ram_gb=None) -> str | None:
    """
    Extract and clean storage configuration into compact lowercase slugs (e.g. '512gb', '1tb+256gb').
    """
    cleaned = None
    if raw_storage is not None and not pd.isnull(raw_storage):
        cleaned = clean_storage_value(raw_storage, ram_gb)
        
    if not cleaned and title is not None and not pd.isnull(title):
        cleaned = clean_storage_value(title, ram_gb)
        
    return cleaned
