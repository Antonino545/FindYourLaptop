"""
pipeline/stores/without_store.py
---------------------------------
Ingestion layer for laptops_specs_without_store.

Responsibility
--------------
Load raw laptop specifications from laptops_specs_without_store.csv.
If an affiliate sheet (affiliate_links.csv) exists, perform a merge on product_id.
If not, fall back to Google Search links (https://www.google.com/search?q={product_id}) and Store="Google".
Ensure data conforms to the standard DB schema.
"""

import os
import re
import sqlite3
import sys
from pathlib import Path

import numpy as np
import pandas as pd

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
    "Price", "ScreenSize", "Resolution", "Images",
    "Touchscreen", "Convertible", "ItemWeight",
    "Length", "Width", "Height", "Year",
    "BatteryLife", "Category", "Affiliate_link", "DedicatedGPU",
]


def _normalize_brand(title) -> str:
    if pd.isna(title) or not isinstance(title, str) or not title.strip():
        return "Unknown"
    raw_brand = title.strip().split()[0].lower()
    return _BRAND_MAP.get(raw_brand, title.strip().split()[0])


def _clean_string_column(series: pd.Series) -> pd.Series:
    """Normalize a text column: remove HTML entities, trademarks, extra spaces."""
    s = series.astype(str)
    s = s.str.replace("&nbsp;", " ", regex=False)
    s = s.str.replace("\u00a0", " ", regex=False)
    s = s.str.replace("®", "", regex=False)
    s = s.str.replace("™", "", regex=False)
    s = s.str.replace(r"\s+", " ", regex=True).str.strip()
    return s.where(~s.str.lower().isin(["nan", "none", "n/d", ""]), other=None)


def _write_to_db(df: pd.DataFrame, db_path: str) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute(_CREATE_TABLE_SQL)
    conn.commit()

    # Clear existing records only for the stores being ingested to keep other stores (like Amazon) intact
    stores_to_delete = df["Store"].dropna().unique().tolist()
    if stores_to_delete:
        placeholders_del = ", ".join(["?"] * len(stores_to_delete))
        cursor.execute(
            f"DELETE FROM laptops WHERE Store IN ({placeholders_del});",
            stores_to_delete
        )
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
    if pd.notna(val) and val > 0.0:
        return float(val)
        
    # 1. Look for a number followed by double quotes or single quotes in Title or Description
    quote_pattern = r'\b(1[0-9](?:\.[0-9]+)?)\s*(?:\"\"|\"|\'\')'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            m = re.search(quote_pattern, text)
            if m:
                try:
                    v = float(m.group(1))
                    if 10.0 <= v <= 22.0:
                        return v
                except ValueError:
                    pass

    # 2. Look for the general pattern (inch, inches, fhd, etc.)
    general_pattern = r'\b(1[0-9](?:\.[0-9]+)?)\s*(?:-inch|inch|inches|in\b|”|“|fhd|hd|uhd|ips|oled|display|screen|lcd|led)'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            m = re.search(general_pattern, text, re.IGNORECASE)
            if m:
                try:
                    v = float(m.group(1))
                    if 10.0 <= v <= 22.0:
                        return v
                except ValueError:
                    pass

    # 3. Model series mappings
    title = row.get("Title")
    if isinstance(title, str) and title.strip():
        title_lower = title.lower()
        if "f15" in title_lower or "a15" in title_lower:
            return 15.6
        if "f17" in title_lower or "a17" in title_lower:
            return 17.3
        if "g16" in title_lower:
            return 16.0
        if "g18" in title_lower:
            return 18.0

    # 4. Standalone standard size numbers (e.g. "16" in title)
    standard_sizes = {11.6, 12.0, 12.2, 12.3, 13.0, 13.3, 13.4, 14.0, 14.5, 15.0, 15.1, 15.3, 15.6, 16.0, 17.0, 17.3, 18.0, 18.4}
    standalone_pattern = r'\b(1[0-9](?:\.[0-9]+)?)\b'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            matches = re.findall(standalone_pattern, text)
            for match in matches:
                try:
                    v = float(match)
                    if v in standard_sizes:
                        return v
                except ValueError:
                    pass

    return 0.0

def _extract_ram_ingest(row) -> str:
    val = str(row.get("RAM")).strip().lower()
    if val and val not in ("nan", "none", "n/d", ""):
        return row.get("RAM")
    pattern = r'\b(4|8|12|16|24|32|48|64|96|128)\s*gb\b'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                return f"{m.group(1)} GB"
    return "Unknown"

def _extract_cpu_ingest(row) -> str:
    val = str(row.get("CPU")).strip().lower()
    if val and val not in ("nan", "none", "n/d", ""):
        return row.get("CPU")
    pattern = r'\b(intel\s*core\s*i[3579]|i[3579]-?[0-9]{4,5}[a-z]*|ryzen\s*[3579]|r[3579]-?[0-9]{4}|intel\s*ultra\s*[579]|core\s*ultra\s*[579]|celeron|pentium|athlon|apple\s*m[1234]\b|m[1234]\s*chip|m[1234]\s*pro|m[1234]\s*max|snapdragon\s*x\s*elite|snapdragon\s*x\s*plus)\b'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                return m.group(1).upper()
    return "Unknown"

def _extract_storage_ingest(row) -> str:
    val = str(row.get("Storage")).strip().lower()
    if val and val not in ("nan", "none", "n/d", ""):
        return row.get("Storage")
    pattern = r'\b(128|256|512|500|960|1000|2000)\s*(?:gb|tb)?\s*(?:ssd|emmc|hdd|nvme|pcie)\b|\b(1|2)\s*tb\s*(?:ssd|emmc|hdd|nvme|pcie)\b'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                return m.group(0).upper()
    return "Unknown"

def _extract_gpu_ingest(row) -> str:
    val = str(row.get("GPU")).strip().lower()
    if val and val not in ("nan", "none", "n/d", ""):
        return row.get("GPU")
    pattern = r'\b(rtx\s*[34]0[56789]0|gtx\s*[12]0[5678]0|radeon\s*rx\s*[67][0-9]00|intel\s*iris\s*xe|intel\s*uhd|geforce|nvidia|intel\s*arc|amd\s*radeon)\b'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                return m.group(1).upper()
    return "Unknown"

def _extract_os_ingest(row) -> str:
    val = str(row.get("OS")).strip().lower()
    if val and val not in ("nan", "none", "n/d", ""):
        return row.get("OS")
    pattern = r'\b(windows\s*11|windows\s*10|macos|os\s*x|chrome\s*os|chromebook|linux|ubuntu)\b'
    for col in ("Title", "Description"):
        text = row.get(col)
        if isinstance(text, str) and text.strip():
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                return m.group(1).capitalize()
    return "Unknown"


def ingest(parquet_path: str | Path, db_path: str | Path) -> int:
    """
    Load technical specifications, merge with optional affiliate links, and write to SQLite.
    """
    parquet_path = Path(parquet_path)
    db_path = Path(db_path)

    print(f"[WithoutStore] Loading specifications from {parquet_path} ...")
    df_specs = pd.read_parquet(parquet_path)
    print(f"[WithoutStore] Loaded {len(df_specs):,} specifications.")

    # 1. Standardize specs primary key column to match DB
    df_specs = df_specs.rename(columns={"product_id": "Product_code"})
    df_specs = df_specs.dropna(subset=["Product_code"])
    df_specs["Product_code"] = df_specs["Product_code"].astype(str).str.strip()
    df_specs = df_specs[df_specs["Product_code"] != ""]

    # 2. Extract description (from 'Description' or 'description' column)
    desc_col = "Description" if "Description" in df_specs.columns else "description"
    df_specs["Description"] = df_specs[desc_col].fillna("").astype(str).str.strip()

    # Split Title -> Title + Description (same as amazon.py)
    split = df_specs["Title"].astype(str).str.split(",", n=1, expand=True)
    df_specs["Title"] = split[0].str.strip()
    if 1 in split.columns:
        title_desc = split[1].fillna("").str.strip()
        mask = title_desc != ""
        df_specs.loc[mask, "Description"] = title_desc[mask] + " | " + df_specs.loc[mask, "Description"]
        df_specs["Description"] = df_specs["Description"].str.strip(" | ")

    # 3. Extract and normalize Brand
    df_specs["Brand"] = df_specs["Title"].apply(_normalize_brand)
    df_specs.loc[df_specs["Brand"].str.lower().isin(_INVALID_BRANDS), "Brand"] = "Unknown"

    # 4. Map booleans
    # Touchscreen maps from 'Y'/'N' to 1/0
    df_specs["Touchscreen"] = (
        df_specs["Touchscreen"]
        .astype(str)
        .str.upper()
        .str.strip()
        .map({"Y": 1, "N": 0})
        .fillna(0)
        .astype(int)
    )
    # Convertible maps from 'Yes'/'No' to 1/0
    df_specs["Convertible"] = (
        df_specs["Convertible"]
        .astype(str)
        .str.lower()
        .str.strip()
        .map({"yes": 1, "no": 0})
        .fillna(0)
        .astype(int)
    )
    # DedicatedGPU maps from 'Yes'/'No' to 'True'/'False'
    df_specs["DedicatedGPU"] = (
        df_specs["DedicatedGPU"]
        .astype(str)
        .str.lower()
        .str.strip()
        .map({"yes": "True", "no": "False"})
        .fillna("False")
    )

    # 5. Handle Physical specs conversion
    # Weight is in grams in the specs CSV. Convert to pounds: weight_grams / 453.59237
    df_specs["ItemWeight"] = pd.to_numeric(df_specs["ItemWeight"], errors="coerce").fillna(0.0) / 453.59237
    # Dimensions are in mm in the specs CSV. Convert to cm: value / 10.0
    df_specs["Length"] = pd.to_numeric(df_specs["Length"], errors="coerce").fillna(0.0) / 10.0
    df_specs["Width"] = pd.to_numeric(df_specs["Width"], errors="coerce").fillna(0.0) / 10.0
    df_specs["Height"] = pd.to_numeric(df_specs["Height"], errors="coerce").fillna(0.0) / 10.0

    # 6. Year and ScreenSize
    df_specs["Year"] = pd.to_numeric(df_specs["Year"], errors="coerce").fillna(0).astype(int)
    
    # Fallback extraction from Title and Description for missing/invalid specifications
    df_specs["ScreenSize"] = df_specs.apply(_extract_screen_size_ingest, axis=1)
    df_specs["RAM"] = df_specs.apply(_extract_ram_ingest, axis=1)
    df_specs["CPU"] = df_specs.apply(_extract_cpu_ingest, axis=1)
    df_specs["Storage"] = df_specs.apply(_extract_storage_ingest, axis=1)
    df_specs["GPU"] = df_specs.apply(_extract_gpu_ingest, axis=1)
    df_specs["OS"] = df_specs.apply(_extract_os_ingest, axis=1)

    # 7. Check for image column in specs file
    image_col_in_specs = None
    for c in df_specs.columns:
        if c.lower() in ("images", "image", "highpic", "pic500x500", "lowpic", "thumbnail", "img"):
            image_col_in_specs = c
            break

    if image_col_in_specs:
        df_specs["Specs_Images"] = df_specs[image_col_in_specs].fillna("").astype(str).str.strip()
    else:
        df_specs["Specs_Images"] = None

    # 8. Check for affiliate links sheet (affiliate_links.csv)
    affiliate_path = parquet_path.parent / "affiliate_links.csv"
    df_offers = None
    if affiliate_path.exists():
        print(f"[WithoutStore] Affiliate sheet found at {affiliate_path}. Merging...")
        try:
            df_offers = pd.read_csv(affiliate_path, low_memory=False)
            df_offers = df_offers.rename(columns={"product_id": "Product_code"})
            df_offers = df_offers.dropna(subset=["Product_code"])
            df_offers["Product_code"] = df_offers["Product_code"].astype(str).str.strip()
            df_offers = df_offers[df_offers["Product_code"] != ""]
            print(f"[WithoutStore] Loaded {len(df_offers):,} affiliate links.")
        except Exception as e:
            print(f"[WithoutStore] Warning: Could not read affiliate sheet: {e}")
            df_offers = None

    # 9. Perform merge / fallback setup
    if df_offers is not None and not df_offers.empty:
        # Left join specs with offers to keep all specs but replicate them for multiple store offers
        df_merged = pd.merge(df_specs, df_offers, on="Product_code", how="left")
        
        # Identify rows that didn't match any offer, and apply fallback values
        no_offer_mask = df_merged["Store"].isna() | (df_merged["Store"] == "")
        
        df_merged.loc[no_offer_mask, "Store"] = "Google"
        df_merged.loc[no_offer_mask, "Price"] = 0.0
        df_merged.loc[no_offer_mask, "Affiliate_link"] = "https://www.google.com/search?q=" + df_merged.loc[no_offer_mask, "Product_code"]
        
        # For rows with offers, fill missing Affiliate_link or Store just in case
        df_merged["Store"] = df_merged["Store"].fillna("Google")
        df_merged["Price"] = pd.to_numeric(df_merged["Price"], errors="coerce").fillna(0.0)
        df_merged["Affiliate_link"] = df_merged["Affiliate_link"].fillna("https://www.google.com/search?q=" + df_merged["Product_code"])
        
        # Resolve Images column
        # Priority: 1) Specs_Images (if present) 2) Images from affiliate links 3) Fallback placeholder
        if "Images" in df_merged.columns:
            df_merged["Images"] = df_merged["Specs_Images"].fillna(df_merged["Images"])
        else:
            df_merged["Images"] = df_merged["Specs_Images"]
            
        df_merged["Images"] = df_merged["Images"].fillna("https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=400")
        df = df_merged
    else:
        # No affiliate links sheet - apply fallbacks to all
        print("[WithoutStore] No affiliate links merged. Setting all stores to 'Google' search fallback.")
        df = df_specs.copy()
        df["Store"] = "Google"
        df["Price"] = 0.0
        df["Affiliate_link"] = "https://www.google.com/search?q=" + df["Product_code"]
        df["Images"] = df["Specs_Images"].fillna("https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=400")

    # 10. Fill remaining DB target columns
    df["BatteryLife"] = np.nan
    df["Category"] = None

    # Clean string columns
    for col in ["Title", "Brand", "CPU", "RAM", "Storage", "GPU", "OS",
                "Resolution", "Description", "Product_code"]:
        if col in df.columns:
            df[col] = _clean_string_column(df[col])

    # 11. Write to DB
    print(f"[WithoutStore] Upserting {len(df):,} records into {db_path} ...")
    _write_to_db(df, str(db_path))
    print(f"[WithoutStore] Done. Ingested {len(df):,} records.")
    return len(df)


if __name__ == "__main__":
    base = Path(__file__).resolve().parents[3]
    csv = base / "data" / "raw" / "laptops_specs_without_store.csv"
    db = base / "data" / "intermediate" / "laptops.db"

    if not csv.exists():
        print(f"Error: {csv} not found.")
        sys.exit(1)

    ingest(csv, db)
