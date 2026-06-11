"""
pipeline/parsers/storage.py
----------------------------
Parse and normalize laptop storage from product titles and raw fields.
"""

import re
import pandas as pd

def extract_harddrive_from_title(title, current_harddisk):
    if not isinstance(title, str):
        title = str(title)
    matches = re.findall(r"((32|64|128|256|512)\s*GB|(1|2|3|4)\s*TB)", title, re.IGNORECASE)

    if matches:
        capacities = [match[0].replace(" ", "") for match in matches]
        return "+".join(capacities).strip()

    if pd.isnull(current_harddisk) or str(current_harddisk).lower() in ('nan', 'none', ''):
        return None
    return current_harddisk.replace(" ", "").upper() if isinstance(current_harddisk, str) else current_harddisk


def clean_hard_drive(value):
    if pd.isnull(value) or str(value).lower() in ('nan', 'none', ''):
        return None
    value = str(value)
    value = re.sub(
        r'-hdd|-ssd|hdd|ssd|sshd|emmc|nvme|sata|flashmemory|serialata600|embeddedmultimediacard|hybrid_drive|iii|serialata|hybriddrive|hybrid|5400rpmharddrive',
        '', value, flags=re.IGNORECASE)
    value = re.sub(r'1024gb|1000gb', '1tb', value, flags=re.IGNORECASE)
    value = value.replace(" ", "").lower()
    return value if value not in ('nan', 'none', '') else None


def parse_storage(title, raw_storage=None, ram_gb=None) -> str | None:
    """
    Extract and clean storage configuration into compact lowercase slugs (e.g. '512gb', '1tb+256gb').
    """
    extracted = extract_harddrive_from_title(title, raw_storage)
    cleaned = clean_hard_drive(extracted)
    if not cleaned:
        return None

    storage_val = str(cleaned).lower()
    
    # Standardize replacements
    storage_val = re.sub(r'1000 gb|1024 gb', '1tb', storage_val)
    storage_val = re.sub(r'2000 gb|2048 gb', '2tb', storage_val)
    storage_val = re.sub(r'3072 gb|3000 gb', '3tb', storage_val)
    storage_val = re.sub(r'4000 gb|4096 gb', '4tb', storage_val)
    storage_val = storage_val.replace(" ", "")
    
    return storage_val if storage_val else None
