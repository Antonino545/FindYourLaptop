import os
import io
import gzip
import zipfile
import requests
import pandas as pd
from dotenv import load_dotenv

# BASE_DIR is Python/pipeline/
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# .env is in Python/ (one directory up)
load_dotenv(os.path.abspath(os.path.join(BASE_DIR, "..", ".env")))

def download_feed_bytes(url):
    print(f"[Awin Feed] Fetching URL: {url}")
    try:
        response = requests.get(url, stream=True, timeout=60)
        response.raise_for_status()
        return response.content
    except Exception as e:
        print(f"[-] Error downloading feed: {e}")
        return None

def decompress_content(content):
    if not content:
        return None

    # Check magic bytes for ZIP: PK\x03\x04
    if content.startswith(b'PK\x03\x04'):
        print("[Awin Feed] ZIP compression detected. Extracting...")
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as z:
                csv_filename = z.namelist()[0]
                print(f"[Awin Feed] Extracting file: {csv_filename}")
                return z.read(csv_filename)
        except Exception as e:
            print(f"[-] ZIP extraction failed: {e}")
            return None

    # Check magic bytes for GZIP: \x1f\x8b
    if content.startswith(b'\x1f\x8b'):
        print("[Awin Feed] GZIP compression detected. Decompressing...")
        try:
            return gzip.decompress(content)
        except Exception as e:
            print(f"[-] GZIP decompression failed: {e}")
            return None

    # Uncompressed raw content
    return content

def filter_laptops(df, store_name):
    initial_rows = len(df)
    print(f"[Cleaner] Input rows for {store_name}: {initial_rows}")
    
    # Standardize column comparison by making keys lowercase
    cols = {c.lower(): c for c in df.columns}
    
    mask = pd.Series(True, index=df.index)
    
    # 1. Store-specific filtering rules
    if store_name.lower() == 'acer':
        if 'merchant_category' in cols:
            mc_col = cols['merchant_category']
            # Acer feed uses merchant_category 328 for Laptops
            mask = df[mc_col].astype(str).str.strip() == '328'
            print(f"[Cleaner] Filtering Acer by merchant_category == 328")
        elif 'category_name' in cols:
            cat_col = cols['category_name']
            mask = df[cat_col].astype(str).str.lower().str.contains('laptop|notebook', na=False)
            print(f"[Cleaner] Fallback: Filtering Acer by category_name")
    else:
        # Generic store filtering: look for laptop categories
        if 'category_name' in cols:
            cat_col = cols['category_name']
            mask = df[cat_col].astype(str).str.lower().str.contains('laptop|notebook|computer portatili', na=False)
            print(f"[Cleaner] Filtering {store_name} by category_name")
        elif 'merchant_category' in cols:
            mc_col = cols['merchant_category']
            mask = df[mc_col].astype(str).str.lower().str.contains('laptop|notebook|computer portatili', na=False)
            print(f"[Cleaner] Filtering {store_name} by merchant_category")
            
    filtered_df = df[mask].copy()
    
    # 2. Fallback: if the filter was too aggressive (result is empty) but raw wasn't,
    # perform a looser keyword check on product name.
    if filtered_df.empty and not df.empty:
        print("[Cleaner] Category filtering yielded 0 results. Falling back to keyword title scan...")
        if 'product_name' in cols:
            pn_col = cols['product_name']
            looser_mask = df[pn_col].astype(str).str.lower().str.contains('laptop|notebook|chromebook|book|ultrabook', na=False)
            filtered_df = df[looser_mask].copy()
            
    # 3. Fallback: if still empty, keep the original dataframe (do not drop everything)
    if filtered_df.empty and not df.empty:
        print("[Cleaner] Warning: No products matched filters. Keeping all products to avoid data loss.")
        filtered_df = df.copy()

    print(f"[Cleaner] Cleaned rows for {store_name}: {len(filtered_df)} (dropped {initial_rows - len(filtered_df)})")
    return filtered_df

def main():
    # Find Awin feed URLs from environment variables
    awin_feeds = {}
    for key, value in os.environ.items():
        if key.startswith("AWIN_FEED_"):
            store_name = key[10:].capitalize()
            awin_feeds[store_name] = value

    if not awin_feeds:
        print("[-] No AWIN_FEED_* variables configured in environment/.env file.")
        return

    print(f"[+] Found {len(awin_feeds)} feed configurations: {list(awin_feeds.keys())}")
    
    # data/raw/ is two directories up from pipeline/
    raw_dir = os.path.abspath(os.path.join(BASE_DIR, "..", "..", "data", "raw"))
    os.makedirs(raw_dir, exist_ok=True)

    for store_name, url in awin_feeds.items():
        print(f"\n--- Processing Store: {store_name} ---")
        
        # 1. Download
        raw_bytes = download_feed_bytes(url)
        if not raw_bytes:
            print(f"[-] Skipping {store_name} due to download failure.")
            continue
            
        # 2. Decompress
        csv_bytes = decompress_content(raw_bytes)
        if not csv_bytes:
            print(f"[-] Skipping {store_name} due to decompression failure.")
            continue
            
        # 3. Load to Pandas
        try:
            # Try parsing with UTF-8 first, fallback to ISO-8859-1 (Latin-1)
            try:
                df = pd.read_csv(io.BytesIO(csv_bytes), dtype=str)
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(csv_bytes), dtype=str, encoding='latin1')
                
            print(f"[+] Loaded CSV with {len(df)} rows.")
        except Exception as e:
            print(f"[-] Error parsing CSV: {e}")
            continue

        # 4. Clean & Filter
        cleaned_df = filter_laptops(df, store_name)
        
        # 5. Save
        output_file = os.path.join(raw_dir, f"{store_name}.csv")
        try:
            cleaned_df.to_csv(output_file, index=False)
            print(f"[+] Successfully saved cleaned feed to: {output_file}")
        except Exception as e:
            print(f"[-] Error saving CSV file: {e}")

if __name__ == "__main__":
    main()
