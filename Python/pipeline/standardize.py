"""
pipeline/standardize.py
------------------------
Universal standardization stage.

Reads raw laptop records from laptops.db, applies all parsers to each
field, then writes a clean Parquet file ready for search and embeddings.

Flow
----
    laptops.db  →  [parsers]  →  [categorize]  →  LaptopDataCleanedCategory.parquet

Usage
-----
    python -m pipeline.standardize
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

from pipeline.parsers.cpu import parse_cpu
from pipeline.parsers.gpu import parse_gpu, is_dedicated_gpu
from pipeline.parsers.ram import parse_ram
from pipeline.parsers.storage import parse_storage
from pipeline.parsers.os_parser import parse_os
from pipeline.categorize import categorize


# ---------------------------------------------------------------------------
# Physical dimension categorization helpers
# ---------------------------------------------------------------------------

def _bin(value: float, thresholds: list[float], labels: list[str]) -> str:
    """Map a numeric value to a label based on ascending thresholds."""
    if pd.isna(value) or value == 0:
        return "Unknown"
    for threshold, label in zip(thresholds, labels[:-1]):
        if value < threshold:
            return label
    return labels[-1]


_LENGTH_LABELS  = ["Ultra-Compact", "Compact", "Standard", "Large"]
_WIDTH_LABELS   = ["Narrow", "Medium", "Wide", "Extra-Wide"]
_HEIGHT_LABELS  = ["Thin", "Medium", "Thick", "Very-Thick"]
_WEIGHT_LABELS  = ["Light", "Medium", "Heavy", "Very-Heavy"]


# ---------------------------------------------------------------------------
# Row-level standardization
# ---------------------------------------------------------------------------

def _standardize_row(row: pd.Series) -> dict:
    """
    Apply all parsers to a single laptop row.

    Returns a dict of the standardized fields (merged back into the DataFrame).
    """
    # CPU
    cpu = parse_cpu(row.get("CPU"), row.get("Title", ""))
    cpu_slug = (cpu or "unknown").lower()

    # RAM
    ram_gb = parse_ram(row.get("RAM"))

    # Storage
    storage = parse_storage(
        title=row.get("Title", ""),
        raw_storage=row.get("Storage"),
        ram_gb=ram_gb,
    )

    # GPU + VRAM
    gpu_slug, vram = parse_gpu(
        raw_gpu=row.get("GPU"),
        title=row.get("Title", ""),
    )

    # OS
    os_slug = parse_os(row.get("OS"), row.get("Brand", ""))

    return {
        "CPU":         cpu_slug,
        "RAM":         ram_gb,
        "Storage":     storage,
        "GPU":         gpu_slug,
        "VRAM":        vram,
        "DedicatedGPU": is_dedicated_gpu(gpu_slug),
        "OS":          os_slug,
    }


# ---------------------------------------------------------------------------
# Physical specs helpers
# ---------------------------------------------------------------------------

def _add_physical_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Compute weight in kg, dimension strings, and category labels."""
    df = df.copy()

    # Numeric dimensions (raw columns in cm from ingestor)
    for col in ["Length", "Width", "Height", "ItemWeight"]:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0)

    # Weight kg (ItemWeight is in pounds from Amazon)
    df["ItemWeightKg"] = (df["ItemWeight"] * 0.45359237).round(4)

    # Compact measurement string
    df["LaptopMeasurements"] = df.apply(
        lambda r: f"{int(r['Length'])}×{int(r['Width'])}×{int(r['Height'])} cm"
        if r["Length"] > 0 and r["Width"] > 0 and r["Height"] > 0 else None,
        axis=1,
    )

    # Categorized labels
    df["Length"]     = df["Length"].apply(_bin, args=([30, 35, 40], _LENGTH_LABELS))
    df["Width"]      = df["Width"].apply(_bin, args=([25, 30, 35], _WIDTH_LABELS))
    df["Height"]     = df["Height"].apply(_bin, args=([2, 2.5, 3, 4], _HEIGHT_LABELS))
    df["ItemWeight"] = df["ItemWeightKg"].apply(_bin, args=([1.5, 2, 2.5, 3], _WEIGHT_LABELS))

    df["ScreenSize"] = pd.to_numeric(df["ScreenSize"], errors="coerce").fillna(0.0)
    df["Price"]      = pd.to_numeric(df["Price"],      errors="coerce").fillna(0.0)

    return df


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
    and write the result as a Parquet file.

    Parameters
    ----------
    db_path : str | Path
        Path to the unified SQLite database.
    parquet_path : str | Path
        Destination path for the cleaned Parquet file.

    Returns
    -------
    int
        Number of unique laptops written.
    """
    db_path      = Path(db_path)
    parquet_path = Path(parquet_path)

    if not db_path.exists():
        print(f"[Standardize] Error: database not found at {db_path}")
        sys.exit(1)

    print(f"[Standardize] Loading records from {db_path} ...")
    conn = sqlite3.connect(db_path)
    df = pd.read_sql_query("SELECT * FROM laptops", conn)
    conn.close()
    print(f"[Standardize] Loaded {len(df):,} records.")

    # Preserve raw CPU/GPU for reference (used by SemanticSearch)
    df["CPU_raw"] = df["CPU"].fillna("unknown")
    df["GPU_raw"] = df["GPU"].fillna("integrated")

    # ---- Apply all parsers (row-by-row) -------------------------------------
    print("[Standardize] Applying parsers (CPU, RAM, Storage, GPU, OS) ...")
    parsed = df.apply(_standardize_row, axis=1, result_type="expand")
    for col in parsed.columns:
        df[col] = parsed[col]

    # ---- Booleans -----------------------------------------------------------
    def _to_bool(val) -> bool:
        if isinstance(val, bool):
            return val
        return str(val).lower().strip() in ("true", "1", "yes")

    df["Touchscreen"]  = df["Touchscreen"].apply(_to_bool)
    df["Convertible"]  = df["Convertible"].apply(_to_bool)
    df["DedicatedGPU"] = df["DedicatedGPU"].apply(_to_bool)

    # ---- Physical dimension columns -----------------------------------------
    print("[Standardize] Computing physical dimension labels ...")
    df = _add_physical_columns(df)

    # ---- Categorize ---------------------------------------------------------
    print("[Standardize] Categorizing laptops ...")
    df = categorize(df)

    # ---- Drop helper columns not needed in final output ---------------------
    df.drop(columns=["Description", "Category"], errors="ignore", inplace=True)

    # ---- Write Parquet ------------------------------------------------------
    df = _clean_for_parquet(df)
    parquet_path.parent.mkdir(parents=True, exist_ok=True)

    n_unique = df["Product_code"].nunique()
    print(f"[Standardize] Writing {len(df):,} rows ({n_unique:,} unique products) to {parquet_path} ...")
    df.to_parquet(parquet_path, index=False)
    print("[Standardize] Done.")
    return len(df)


# ---------------------------------------------------------------------------
# CLI entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    base   = Path(__file__).resolve().parents[2]
    db     = base / "data" / "laptops.db"
    output = base / "data" / "LaptopDataCleanedCategory.parquet"
    standardize(db, output)
