"""
pipeline/stores/amazon.py
--------------------------
Amazon-specific ingestion layer.

Responsibility
--------------
Load raw Amazon CSV data, apply store-specific transformations,
and write the results to the unified SQLite database (laptops.db).

The output of this stage conforms to the standard DB schema defined
in pipeline/schema.py — no field-level parsing (CPU/GPU/RAM/etc.) happens
here. That is handled in pipeline/standardize.py.

Usage
-----
    from pipeline.stores.amazon import ingest
    ingest(csv_path, db_path)

    # or run directly:
    python -m pipeline.stores.amazon
"""

import ast
import json
import os
import re
import sqlite3
import sys
from pathlib import Path

import numpy as np
import pandas as pd

# ---------------------------------------------------------------------------
# Column mapping: Amazon CSV/detail key → standard schema column
# ---------------------------------------------------------------------------
_RENAME_MAP: dict[str, str] = {
    "title":                        "Title",
    "images":                       "Images",
    "price":                        "Price",
    "Brand":                        "Brand",
    "CPU Model":                    "CPU",
    "Ram Memory Installed Size":    "RAM",
    "Hard Drive":                   "Storage",
    "Graphics Coprocessor":         "GPU",
    "Operating System":             "OS",
    "Max Screen Resolution":        "Resolution",
    "Standing screen display size": "ScreenSize",
    "parent_asin":                  "Product_code",
    "Item Weight":                  "ItemWeight_raw",
    "Product Dimensions":           "Dimensions_raw",
    "Date First Available":         "DateAvailable",
    "Card Description":             "CardDescription",
}

# Brand normalization table
_BRAND_MAP: dict[str, str] = {
    "acer": "Acer",
    "asus": "ASUS", "asuslaptop": "ASUS", "asus sbg commercial": "ASUS",
    "asus laptops": "ASUS", "vivobook": "ASUS",
    "dell": "Dell", "delllaptop": "Dell",
    "hp": "HP", "hp inc.": "HP", "hewlett packard": "HP",
    "hhp": "HP", "hplaptops": "HP",
    "lenovo": "Lenovo", "lenovo premium": "Lenovo", "lenovo education": "Lenovo",
    "lenovo idea": "Lenovo", "ideapad": "Lenovo",
    "samsung": "Samsung",
    "lg gram": "LG", "lg": "LG",
    "microsoft": "Microsoft",
    "apple": "Apple",
    "razer": "Razer",
    "msi": "MSI",
    "huawei": "Huawei",
    "toshiba": "Toshiba",
    "dynabook": "Dynabook",
    "jumper": "Jumper",
    "evolve3": "Evolve",
    "iproda": "IProda",
}

_INVALID_BRANDS = frozenset(
    {"33", "44", "66", "6666", "n\\c", "n\\w", "n\\", "nan", "none", "unknown", ""}
)

# Keep laptops released from this year onwards.
# Year=0 means Amazon didn't publish a release date — these are kept (not old products).
_MIN_YEAR = 2016


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _strip_surrogates(value):
    """Recursively remove lone surrogate characters from strings/dicts/lists."""
    if isinstance(value, str):
        return re.sub(r"[\ud800-\udfff]", "", value)
    if isinstance(value, dict):
        return {_strip_surrogates(k): _strip_surrogates(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_strip_surrogates(i) for i in value]
    return value


def _parse_details_json(raw) -> dict:
    """Parse the Amazon 'details' column (JSON-like dict or string) into a dict."""
    if isinstance(raw, dict):
        return _strip_surrogates(raw)
    if isinstance(raw, str):
        raw = re.sub(r"[\ud800-\udfff]", "", raw)
        try:
            return _strip_surrogates(ast.literal_eval(raw))
        except Exception:
            pass
        try:
            return _strip_surrogates(json.loads(raw))
        except Exception:
            pass
    return {}


def _parse_weight_pounds(raw) -> float:
    """Extract weight in pounds from a string like '4.5 Pounds', '72 Ounces' or '1.8 Kilograms'. Returns 0.0 on failure."""
    if pd.isna(raw):
        return 0.0
    s = str(raw).lower().strip()
    m = re.search(r"([\d.]+)", s)
    if not m:
        return 0.0
    val = float(m.group(1))
    if "ounce" in s or "oz" in s:
        return val / 16.0
    if "kilogram" in s or "kg" in s:
        return val * 2.20462
    if "gram" in s:
        return val * 0.00220462
    return val


def _parse_dimensions_cm(dim_str) -> tuple[float, float, float]:
    """
    Extract Length × Width × Height from a dimension string.
    Converts from inches to cm if the string mentions 'inches' or '"'.
    Returns (0.0, 0.0, 0.0) on failure.
    """
    if pd.isna(dim_str):
        return 0.0, 0.0, 0.0
    s = str(dim_str)
    is_inches = bool(re.search(r'inches|inch|"', s, re.IGNORECASE))
    # Normalize separators
    cleaned = re.sub(r"inches|\"|\binch(es)?\b|[whd]", "", s.lower(), re.IGNORECASE)
    cleaned = re.sub(r"\s*[×*x]\s*", " x ", cleaned)
    parts = cleaned.split("x")
    if len(parts) != 3:
        return 0.0, 0.0, 0.0
    try:
        dims = [float(re.search(r"[\d.]+", p).group()) for p in parts]
    except (AttributeError, ValueError):
        return 0.0, 0.0, 0.0
    if is_inches:
        dims = [d * 2.54 for d in dims]
    return tuple(round(d, 4) for d in dims)  # type: ignore[return-value]


def _clean_string_column(series: pd.Series) -> pd.Series:
    """Normalize a text column: remove HTML entities, trademarks, extra spaces."""
    s = series.astype(str)
    s = s.str.replace("&nbsp;", " ", regex=False)
    s = s.str.replace("\u00a0", " ", regex=False)
    s = s.str.replace("®", "", regex=False)
    s = s.str.replace("™", "", regex=False)
    s = s.str.replace(r"\s+", " ", regex=True).str.strip()
    return s.where(~s.str.lower().isin(["nan", "none", "n/d", ""]), other=None)


def _normalize_brand(raw_brand) -> str:
    """Map a raw brand string to its canonical name."""
    b = str(raw_brand).strip().lower() if pd.notna(raw_brand) else ""
    return _BRAND_MAP.get(b, str(raw_brand).strip() if pd.notna(raw_brand) else "Unknown")


# ---------------------------------------------------------------------------
# DB setup
# ---------------------------------------------------------------------------

_CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS laptops (
    Product_code    TEXT,
    Store           TEXT,
    Title           TEXT,
    Description     TEXT,
    Brand           TEXT,
    CPU             TEXT,
    RAM             TEXT,
    Storage         TEXT,
    GPU             TEXT,
    OS              TEXT,
    Price           REAL,
    OldPrice        REAL,
    ScreenSize      REAL,
    Resolution      TEXT,
    Images          TEXT,
    Touchscreen     INTEGER,
    Convertible     INTEGER,
    ItemWeight      REAL,
    Length          REAL,
    Width           REAL,
    Height          REAL,
    Year            INTEGER,
    BatteryLife     REAL,
    Category        TEXT,
    Affiliate_link  TEXT,
    DedicatedGPU    TEXT,
    PRIMARY KEY (Product_code, Store)
);
"""

_UPSERT_COLS = [
    "Product_code", "Store", "Title", "Description", "Brand",
    "CPU", "RAM", "Storage", "GPU", "OS",
    "Price", "OldPrice", "ScreenSize", "Resolution", "Images",
    "Touchscreen", "Convertible", "ItemWeight",
    "Length", "Width", "Height", "Year",
    "BatteryLife", "Category", "Affiliate_link", "DedicatedGPU",
]


def _write_to_db(df: pd.DataFrame, db_path: str) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute(_CREATE_TABLE_SQL)
    conn.commit()

    # Migration check: if OldPrice is not in the table, add it
    cursor.execute("PRAGMA table_info(laptops);")
    columns = [row[1] for row in cursor.fetchall()]
    if columns and "OldPrice" not in columns:
        print("[Migration] Adding missing column 'OldPrice' to 'laptops' table...")
        cursor.execute("ALTER TABLE laptops ADD COLUMN OldPrice REAL;")
        conn.commit()

    placeholders = ", ".join(["?"] * len(_UPSERT_COLS))
    updates = ", ".join(
        f"{col}=excluded.{col}"
        for col in _UPSERT_COLS
        if col not in ("Product_code", "Store")
    )
    sql = f"""
    INSERT INTO laptops ({', '.join(_UPSERT_COLS)})
    VALUES ({placeholders})
    ON CONFLICT(Product_code, Store) DO UPDATE SET {updates}
    """

    insert_df = df[_UPSERT_COLS].copy()
    insert_df = insert_df.where(pd.notnull(insert_df), None)
    insert_df["Touchscreen"] = insert_df["Touchscreen"].astype(int)
    insert_df["Convertible"] = insert_df["Convertible"].astype(int)

    data = [tuple(row) for row in insert_df.to_numpy()]
    cursor.executemany(sql, data)
    conn.commit()
    conn.close()


def _extract_screen_size_ingest(row) -> float:
    val = pd.to_numeric(row.get("ScreenSize"), errors="coerce")
    if pd.notna(val) and 7.0 <= val <= 22.0:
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


def ingest(csv_path: str | Path, db_path: str | Path) -> int:
    """
    Load the Amazon raw CSV, clean and normalize it, then upsert into laptops.db.

    Parameters
    ----------
    csv_path : str | Path
        Path to AmazonLaptopData.csv (raw input).
    db_path : str | Path
        Path to the unified SQLite database.

    Returns
    -------
    int
        Number of records written to the database.
    """
    csv_path = Path(csv_path)
    db_path = Path(db_path)

    print(f"[Amazon] Loading {csv_path} ...")
    df = pd.read_csv(csv_path, low_memory=False)
    print(f"[Amazon] Loaded {len(df):,} raw records.")

    # ---- Step 1: Strip surrogate characters from all string columns ----------
    print("[Amazon] Cleaning surrogate characters ...")
    for col in df.select_dtypes(include="object").columns:
        df[col] = df[col].apply(
            lambda x: re.sub(r"[\ud800-\udfff]", "", x) if isinstance(x, str) else x
        )

    # ---- Step 2: Expand the 'details' JSON column ---------------------------
    print("[Amazon] Expanding 'details' column ...")
    details_dicts = df["details"].apply(_parse_details_json).tolist()
    details_df = pd.json_normalize(details_dicts)
    df = pd.concat([df.drop(columns=["details"]), details_df], axis=1)
    df = df.loc[:, ~df.columns.duplicated()]

    # ---- Step 3: Rename columns to standard schema --------------------------
    for src, dst in _RENAME_MAP.items():
        if src not in df.columns:
            df[src] = np.nan
    df = df.rename(columns=_RENAME_MAP)
    df = df.loc[:, ~df.columns.duplicated()]

    # ---- Step 4: Extract image URL ------------------------------------------
    df["Images"] = (
        df["Images"]
        .astype(str)
        .str.extract(r"(https://m\.media-amazon\.com/images/I/.*?\.jpg)")
    )

    # ---- Step 5: Parse weight and dimensions --------------------------------
    df["ItemWeight"] = df["ItemWeight_raw"].apply(_parse_weight_pounds).fillna(0.0)
    df.drop(columns=["ItemWeight_raw"], inplace=True, errors="ignore")

    dims = df["Dimensions_raw"].apply(_parse_dimensions_cm)
    df["Length"] = dims.apply(lambda d: d[0])
    df["Width"]  = dims.apply(lambda d: d[1])
    df["Height"] = dims.apply(lambda d: d[2])
    df.drop(columns=["Dimensions_raw"], inplace=True, errors="ignore")

    # ---- Step 6: Parse year and filter old products -------------------------
    df["DateAvailable"] = pd.to_datetime(
        df["DateAvailable"], format="mixed", errors="coerce"
    )
    df["Year"] = df["DateAvailable"].dt.year.fillna(0).astype(int)
    df.drop(columns=["DateAvailable"], inplace=True, errors="ignore")

    before = len(df)
    # Keep Year=0 (no date available) AND Year >= _MIN_YEAR
    df = df[(df["Year"] == 0) | (df["Year"] >= _MIN_YEAR)].copy()
    dropped = before - len(df)
    print(f"[Amazon] Kept {len(df):,} records (dropped {dropped:,} with Year < {_MIN_YEAR}).")

    # ---- Step 7: Normalize brand --------------------------------------------
    df["Brand"] = df["Brand"].apply(_normalize_brand)
    df.loc[
        df["Brand"].str.lower().isin(_INVALID_BRANDS),
        "Brand"
    ] = "Unknown"

    # ---- Step 8: Touchscreen / Convertible from title -----------------------
    title_lower = df["Title"].astype(str).str.lower()
    df["Touchscreen"] = (
        title_lower.str.contains(r"touch(?:screen)?", regex=True) &
        ~title_lower.str.contains("non-touch", regex=False)
    ).fillna(False)
    df["Convertible"] = (
        title_lower.str.contains(r"convertible|2[-\s]in[-\s]1", regex=True) &
        ~title_lower.str.contains("non-convertible", regex=False)
    ).fillna(False)

    # ---- Step 9: DedicatedGPU flag from 'Card Description' ------------------
    if "CardDescription" in df.columns:
        df["DedicatedGPU"] = (
            df["CardDescription"]
            .astype(str)
            .str.lower()
            .str.contains("dedicated")
            .map({True: "True", False: "False"})
            .fillna("False")
        )
        df.drop(columns=["CardDescription"], inplace=True, errors="ignore")
    else:
        df["DedicatedGPU"] = "False"

    # ---- Step 10: Split Title → Title + Description -------------------------
    split = df["Title"].astype(str).str.split(",", n=1, expand=True)
    df["Title"] = split[0].str.strip()
    df["Description"] = split[1].fillna("").str.strip() if 1 in split.columns else ""

    # ---- Step 11: Clean string columns --------------------------------------
    for col in ["Title", "Brand", "CPU", "RAM", "Storage", "GPU", "OS",
                "Resolution", "Description", "Product_code"]:
        if col in df.columns:
            df[col] = _clean_string_column(df[col])

    # ---- Step 12: Normalize numeric columns ---------------------------------
    df["Price"]      = pd.to_numeric(df["Price"],      errors="coerce").fillna(0.0)
    df["ScreenSize"] = df.apply(_extract_screen_size_ingest, axis=1)
    df["Length"]     = pd.to_numeric(df["Length"],     errors="coerce").fillna(0.0)
    df["Width"]      = pd.to_numeric(df["Width"],      errors="coerce").fillna(0.0)
    df["Height"]     = pd.to_numeric(df["Height"],     errors="coerce").fillna(0.0)
    df["ItemWeight"] = pd.to_numeric(df["ItemWeight"], errors="coerce").fillna(0.0)

    # ---- Step 13: Add constant fields ---------------------------------------
    df["Store"]         = "Amazon"
    df["Affiliate_link"] = "https://www.amazon.com/dp/" + df["Product_code"].astype(str)
    df["Category"]      = None
    df["BatteryLife"]   = np.nan
    df["OldPrice"]      = np.nan

    # ---- Step 14: Write to DB -----------------------------------------------
    print(f"[Amazon] Upserting {len(df):,} records into {db_path} ...")
    _write_to_db(df, str(db_path))
    print(f"[Amazon] Done. {len(df):,} records written.")
    return len(df)


# ---------------------------------------------------------------------------
# CLI entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    base = Path(__file__).resolve().parents[3]
    csv  = base / "data" / "raw" / "AmazonLaptopData.csv"
    db   = base / "data" / "intermediate" / "laptops.db"

    if not csv.exists():
        print(f"Error: {csv} not found.")
        sys.exit(1)

    ingest(csv, db)
