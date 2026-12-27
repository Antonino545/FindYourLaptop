"""
pipeline/standardize.py
------------------------
Universal standardization stage.
"""

import os
import re
import sqlite3
import sys
from pathlib import Path

import numpy as np
import pandas as pd

# Add project root to path so imports work regardless of cwd
_HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(_HERE.parent))

from pipeline.parsers.cpu import parse_cpu, parse_cpu_vectorized
from pipeline.parsers.gpu import parse_gpu, parse_gpu_vectorized
from pipeline.parsers.ram import parse_ram, parse_ram_vectorized
from pipeline.parsers.storage import parse_storage, parse_storage_vectorized
from pipeline.parsers.os_parser import parse_os, parse_os_vectorized
from pipeline.categorize import categorize


# ---------------------------------------------------------------------------
# Physical dimension categorization helpers
# ---------------------------------------------------------------------------

def _bin(value: float, thresholds: list[float], labels: list[str]) -> str:
    """Map a numeric value to a label based on ascending thresholds."""
    if pd.isna(value) or value == 0:
        return "Unknown"
    for i, threshold in enumerate(thresholds):
        if value < threshold:
            return labels[i]
    return labels[-1]


_LENGTH_LABELS  = ["Ultra-Compact", "Compact", "Standard", "Large"]
_WIDTH_LABELS   = ["Narrow", "Medium", "Wide", "Extra-Wide"]
_HEIGHT_LABELS  = ["Thin", "Medium", "Thick", "Very-Thick"]
_WEIGHT_LABELS  = ["Light", "Medium", "Heavy", "Very-Heavy"]


# ---------------------------------------------------------------------------
# Row-level standardization
# ---------------------------------------------------------------------------

# Note: _standardize_row was replaced by vectorized parser calls in standardize()


# ---------------------------------------------------------------------------
# Physical specs helpers
# ---------------------------------------------------------------------------

def _add_physical_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Compute weight in kg, dimension strings, and category labels."""
    df = df.copy()

    # Numeric dimensions (raw columns in cm from ingestor)
    for col in ["Length", "Width", "Height", "ItemWeight"]:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0)

    # Sort length, width, height: Height=min, Width=median, Length=max (cell 23 of AmazonCleaning)
    # Perform this row-wise for valid records
    dims = df[["Length", "Width", "Height"]].values
    dims_sorted = np.sort(dims, axis=1)
    df["Height"] = dims_sorted[:, 0]
    df["Width"] = dims_sorted[:, 1]
    df["Length"] = dims_sorted[:, 2]

    # Apply min/max limits from notebook cells 25 and 26
    df.loc[df['Length'] < 18, 'Length'] = 0
    df.loc[df['Width'] < 12, 'Width'] = 0
    df.loc[df['Height'] < 1, 'Height'] = 0
    
    df.loc[df['Length'] > 50, 'Length'] = 0
    df.loc[df['Width'] > 40, 'Width'] = 0
    df.loc[df['Height'] > 10, 'Height'] = 0

    # Weight kg (ItemWeight is in pounds from Amazon)
    # Wait, the weight in kg in the notebook was computed using: ItemWeight_pounds * 0.453592
    df["ItemWeightKg"] = (df["ItemWeight"] * 0.453592).round(6)

    # Compact measurement string (using regular 'x' like 36x26x2)
    df["LaptopMeasurements"] = df.apply(
        lambda r: f"{int(round(r['Length']))}x{int(round(r['Width']))}x{int(round(r['Height']))}"
        if r["Length"] > 0 and r["Width"] > 0 and r["Height"] > 0 else None,
        axis=1,
    )

    # Categorized labels (using get_categorize_measurement thresholds)
    df["Length"]     = df["Length"].apply(_bin, args=([30, 35, 40], _LENGTH_LABELS))
    df["Width"]      = df["Width"].apply(_bin, args=([25, 30, 35], _WIDTH_LABELS))
    df["Height"]     = df["Height"].apply(_bin, args=([2, 2.5, 3, 4], _HEIGHT_LABELS))
    df["ItemWeight"] = df["ItemWeightKg"].apply(_bin, args=([1.5, 2, 2.5, 3], _WEIGHT_LABELS))

    def _extract_screen_size(row) -> float:
        val = pd.to_numeric(row.get("ScreenSize"), errors="coerce")
        if pd.notna(val) and float(val) > 0.0:
            return float(val)
        pattern = r'\b(1[0-9](?:\.[0-9]+)?)\s*(?:-inch|inch|inches|in\b|\"|\'\'|”|“|fhd|hd|uhd|ips|oled|display|screen|lcd|led)'
        for col in ("Title", "Description"):
            text = row.get(col)
            if isinstance(text, str) and text.strip():
                m = re.search(pattern, text, re.IGNORECASE)
                if m:
                    try:
                        v = float(m.group(1))
                        if 10.0 <= v <= 22.0:
                            return v
                    except ValueError:
                        pass
        return 0.0

    df["ScreenSize"] = df.apply(_extract_screen_size, axis=1)
    df["Price"]      = pd.to_numeric(df["Price"],      errors="coerce").fillna(0.0)

    return df


# ---------------------------------------------------------------------------
# Final storage RAM cleaning helper
# ---------------------------------------------------------------------------

def _clean_storage_val(storage_str, ram_val) -> str | None:
    if not storage_str or pd.isna(storage_str):
        return storage_str
    
    storage = str(storage_str).lower().strip()
    ram = str(ram_val).lower().strip()
    
    parts = [p.strip() for p in storage.split('+') if p.strip()]
    cleaned_parts = []
    
    # Check if there is any large storage component (>= 120GB/128GB or TB)
    has_large_storage = any(
        ('tb' in p) or 
        (re.search(r'^(120|128|256|512|500|960)\s*gb$', p))
        for p in parts
    )
    
    for p in parts:
        m = re.search(r'^(\d+)\s*(gb|tb)?$', p)
        if m:
            num = m.group(1)
            unit = m.group(2) or ''
            
            # 1. If this part represents the RAM
            if num == ram and unit == 'gb':
                continue
            
            # 2. If we have a large storage component, remove any small parts that look like RAM
            if has_large_storage and unit == 'gb' and num in ['8', '12', '16', '24', '32', '64']:
                continue
                
        cleaned_parts.append(p)
        
    if not cleaned_parts:
        cleaned_parts = parts
        
    return '+'.join(cleaned_parts)


# ---------------------------------------------------------------------------
# Parquet serialization helpers
# ---------------------------------------------------------------------------

def _clean_for_parquet(df: pd.DataFrame) -> pd.DataFrame:
    """Remove surrogate characters from string columns before writing Parquet."""
    for col in df.select_dtypes(include="object").columns:
        df[col] = df[col].apply(
            lambda v: re.sub(r"[\ud800-\udfff]", "", str(v))
            if isinstance(v, str) else v
        )
    return df


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def standardize(db_path: str | Path, parquet_path: str | Path) -> int:
    """
    Read raw records from laptops.db, apply all parsers, categorize,
    apply final storage cleaning, filter poor-quality records, and write to Parquet.
    """
    db_path = Path(db_path)
    parquet_path = Path(parquet_path)

    if not db_path.exists():
        print(f"[Standardize] Error: database not found at {db_path}")
        sys.exit(1)

    print(f"[Standardize] Loading records from {db_path} ...")
    conn = sqlite3.connect(db_path)
    # Vectorized pipeline can handle larger chunks, but we'll use 10k for safety
    chunks = pd.read_sql_query("SELECT * FROM laptops", conn, chunksize=10000)

    processed_chunks = []

    for i, df in enumerate(chunks):
        # remove old computer
        df = df[df['Year'] >= 2019].copy()
        if df.empty:
            continue

        # ---- Apply vectorized parsers -----------------------------------------
        # RAM
        df["RAM"] = parse_ram_vectorized(df["RAM"], df["Title"])

        # CPU
        df["CPU"] = parse_cpu_vectorized(df["CPU"], df["Title"], df["Brand"], df["Year"])

        # Storage (using np.vectorize wrapper)
        df["Storage"] = parse_storage_vectorized(df["Title"], df["Storage"], df["RAM"])

        # GPU
        gpu_slug, dedicated_gpu = parse_gpu_vectorized(df["GPU"], df["Title"])
        df["GPU"] = gpu_slug
        df["DedicatedGPU"] = dedicated_gpu

        # OS
        df["OS"] = parse_os_vectorized(df["OS"], df["Title"], df["Brand"])

        processed_chunks.append(df)
        if (i + 1) % 5 == 0:
            print(f"[Standardize] Processed {(i+1)*10000:,} records...")

    conn.close()

    if not processed_chunks:
        print("[Standardize] No records found matching criteria.")
        return 0

    df = pd.concat(processed_chunks)
    print(f"[Standardize] Total records to process: {len(df):,}")

    # ---- Clean Resolution ---------------------------------------------------
    print("[Standardize] Cleaning screen resolution ...")

    def _clean_res(val):
        if pd.isnull(val):
            return None
        s = str(val).strip()
        # Find width and height separated by x, *, X, or ×
        m = re.search(r'(\d{3,5})\s*[\*xX×]\s*(\d{3,5})', s)
        if m:
            return f"{m.group(1)}x{m.group(2)}"
        return None

    df["Resolution"] = df["Resolution"].apply(_clean_res)

    # ---- Normalize Brands ---------------------------------------------------
    print("[Standardize] Normalizing brand names ...")

    def _clean_brand(val):
        if pd.isnull(val):
            return "Unknown"
        b = str(val).strip().lower()
        if b.startswith("lenovo"): return "Lenovo"
        if b.startswith("asus"): return "ASUS"
        if b.startswith("dell"): return "Dell"
        if b.startswith("hp"): return "HP"
        if b.startswith("acer"): return "Acer"
        if b.startswith("samsung"): return "Samsung"
        if b.startswith("apple") or b == "macbook": return "Apple"
        if b.startswith("gigabyte"): return "GIGABYTE"
        if b.startswith("alienware"): return "Alienware"
        if b.startswith("toshiba"): return "Toshiba"
        if b.startswith("msi"): return "MSI"
        if b.startswith("razer"): return "Razer"
        if b.startswith("lg"): return "LG"
        if b.startswith("microsoft"): return "Microsoft"
        if b.startswith("huawei"): return "Huawei"
        if b.startswith("dynabook"): return "Dynabook"
        if b.startswith("jumper"): return "Jumper"
        if b.startswith("gateway"): return "Gateway"
        if b.startswith("predator"): return "Acer"
        return str(val).strip()

    df["Brand"] = df["Brand"].apply(_clean_brand)

    # ---- Booleans -----------------------------------------------------------
    def _to_bool(val) -> bool:
        if isinstance(val, bool):
            return val
        return str(val).lower().strip() in ("true", "1", "yes")

    df["Touchscreen"] = df["Touchscreen"].apply(_to_bool).astype(int)
    df["Convertible"] = df["Convertible"].apply(_to_bool).astype(int)
    df["DedicatedGPU"] = df["DedicatedGPU"].apply(_to_bool)

    # ---- Physical dimension columns -----------------------------------------
    print("[Standardize] Computing physical dimension labels ...")
    df = _add_physical_columns(df)

    # ---- Save intermediate cleaned CSV ---------------------------------------
    csv_path = db_path.parent / "LaptopDataCleaned.csv"
    print(f"[Standardize] Saving intermediate cleaned CSV to {csv_path} ...")
    df.to_csv(csv_path, index=True, index_label='index')

    # ---- Categorize ---------------------------------------------------------
    print("[Standardize] Categorizing laptops ...")
    df = categorize(df)

    # ---- Final storage RAM filter -------------------------------------------
    print("[Standardize] Running final storage clean pass ...")
    df['Storage'] = df.apply(lambda r: _clean_storage_val(r['Storage'], r['RAM']), axis=1)

    # Filter out records where OS parser returned None (Windows 7/vista/etc. filter)
    df = df.dropna(subset=['OS'])

    # Filter out records where CPU is unknown or null
    df = df[df['CPU'] != 'unknown']
    df = df.dropna(subset=['CPU'])

    # ---- Target Columns Selection -------------------------------------------
    target_cols = [
        "Affiliate_link", "Title", "Images", "Price", "Brand", "CPU", "RAM", "Storage",
        "GPU", "DedicatedGPU", "OS", "Resolution", "ScreenSize", "Touchscreen", "Convertible",
        "Width", "Length", "Height", "ItemWeight", "BatteryLife", "Store", "Product_code",
        "Year", "LaptopMeasurements", "ItemWeightKg", "MultiCategories"
    ]
    df = df[target_cols]

    # ---- Filter rows with excessive unknown/NaN data ------------------------
    print("[Standardize] Filtering out records with too many unknown/NaN values ...")

    # You can adjust this number. If a row has more than 5 unknown columns, it gets dropped.
    MAX_UNKNOWN_THRESHOLD = 5

    def is_missing_or_unknown(val) -> bool:
        if pd.isna(val):
            return True
        if isinstance(val, str):
            s = val.lower().strip()
            # Catch common placeholder strings
            if s in ('unknown', 'unknown-os', 'none', 'nan', ''):
                return True
        return False

    # Apply the check across all elements and count the Trues per row
    unknown_counts = df.map(is_missing_or_unknown).sum(axis=1)
    initial_len = len(df)
    df = df[unknown_counts <= MAX_UNKNOWN_THRESHOLD]
    dropped_count = initial_len - len(df)
    print(
        f"[Standardize] Dropped {dropped_count:,} records for having more than {MAX_UNKNOWN_THRESHOLD} missing/unknown values.")
    # make that all the apple-m series have that GPU is m1-pro or m1-max or m1-ultra
    apple_mask = df['CPU'].str.contains('apple-m', case=False, na=False)
    # 2. Assegnazione
    df.loc[apple_mask, 'GPU'] = df.loc[apple_mask, 'CPU']
    # ---- Write Parquet ------------------------------------------------------
    df = _clean_for_parquet(df)
    parquet_path.parent.mkdir(parents=True, exist_ok=True)

    n_unique = df["Product_code"].nunique()
    print(f"[Standardize] Writing {len(df):,} rows ({n_unique:,} unique products) to {parquet_path} ...")
    df.to_parquet(parquet_path, index=False)
    print("[Standardize] Done.")

    return len(df)


if __name__ == "__main__":
    base   = Path(__file__).resolve().parents[2]
    db     = base / "data" / "intermediate" / "laptops.db"
    output = base / "data" / "LaptopDataCleanedCategory.parquet"
    standardize(db, output)
