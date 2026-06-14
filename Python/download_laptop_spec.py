import os
import re
import csv
import gzip
import time
import random
import requests
import xml.etree.ElementTree as ET
import pandas as pd
from datetime import datetime
from requests.auth import HTTPBasicAuth
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

# --- CONFIGURATION ---
USERNAME = "antonino54"
PASSWORD = "aBri@rMV1wV@0C"
LAPTOP_CATEGORY_ID = "151"

# File paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_FILE_PATH = os.path.join(BASE_DIR, "files.index.csv.gz")
AWIN_CSV_PATH = os.path.join(BASE_DIR, "awin.csv")

# Modificato il path di output per riflettere il formato .parquet
OUTPUT_PARQUET_PATH = os.path.join("../data/raw", "laptops_specs_without_store.parquet")

# ==========================================
# PRE-COMPILE REGEX FOR SPEED
# ==========================================
GPU_PATTERNS = [
    re.compile(p, re.IGNORECASE) for p in [
        r"(NVIDIA\s+GeForce\s+RTX\s*\d{3,4})",
        r"(RTX\s*\d{3,4})",
        r"(GTX\s*\d{3,4})",
        r"(AMD\s+Radeon\s+RX\s*\d{3,4})",
        r"(Intel\s+Iris\s+Xe)",
        r"(Intel\s+Arc)",
        r"(NVIDIA\s+[A-Za-z0-9\s]*\d*\s*GB)"
    ]
]
CPU_PATTERN = re.compile(
    r"(Intel\s+Core\s+Ultra\s*\d*|Intel\s+Core\s+i[3579]\s*\d{4,5}[A-Z]*|AMD\s+Ryzen\s+[3579]\s*\d{4,5}[A-Z]*)",
    re.IGNORECASE)
RAM_PATTERN = re.compile(r"(\d+\s*GB\s*DDR[34]?|\d+\s*GB)", re.IGNORECASE)

DEDICATED_GPU_FLAGS = ["rtx", "gtx", "radeon rx", "geforce", "quadro", "a-series"]


# -------------------------
# CLEANING
# -------------------------
def clean(x):
    return str(x).upper().strip().replace(" ", "")


def safe(x):
    return str(x) if pd.notna(x) else ""


# Initialize global variables for the match function
ice_index = pd.DataFrame()
Icecat = pd.DataFrame()


# -------------------------
# MATCH FUNCTION
# -------------------------
def find_match(awin_row):
    mpn = awin_row["mpn"]

    # 1. exact match
    if mpn in ice_index.index:
        match = ice_index.loc[mpn]
        if isinstance(match, pd.DataFrame):
            return match.iloc[0]
        return match

    # 2. partial Acer-style match
    if "." in mpn:
        key = mpn.split(".")[1]
        cand = Icecat[Icecat["m_prod_id"].str.contains(key, na=False)]
        if len(cand) > 0:
            return cand.iloc[0]

    # 3. model fallback
    title = safe(awin_row.get("product_name", "")).lower()
    cand = Icecat[
        Icecat["model_name"].fillna("").str.lower().apply(lambda x: x in title)
    ]
    if len(cand) > 0:
        return cand.iloc[0]

    return None


# ==========================================
# XML PARSING (Italian optimized)
# ==========================================
def parse_icecat_xml_with_pandas(xml_content):
    try:
        root = ET.fromstring(xml_content)
    except ET.ParseError:
        return pd.DataFrame()

    product = root.find(".//Product")
    if product is None:
        if root.tag == "Product":
            product = root
        else:
            return pd.DataFrame()

    pic_500x500 = product.attrib.get("Pic500x500", "")

    features = {
        "product_id": product.findtext("Product_ID") or product.attrib.get("Prod_id"),
        "Title": product.attrib.get("Title", "")
    }

    # Estrazione delle features dal file XML
    for pf in product.findall(".//ProductFeature"):
        name_node = pf.find("Feature/Name")
        if name_node is not None:
            name = name_node.attrib.get("Value")
            val = pf.attrib.get("Value")
            if name and val:
                features[name] = val

    bullets = [
        bp.attrib.get("Value", "")
        for bp in product.findall(".//BulletPoint") + product.findall(".//GeneratedBulletPoint")
    ]
    bullet_text_combined = " | ".join(bullets)

    def get_match(patterns, text):
        for p in patterns:
            m = p.search(text)
            if m:
                return m.group(0)
        return None

    # Estrazione con RegEx
    gpu = get_match(GPU_PATTERNS, bullet_text_combined) if 'GPU_PATTERNS' in globals() else None

    # --- INTELLIGENT STORAGE EXTRACTION ---
    capacita_totale = features.get("Capacità totale di archiviazione", "")
    tipo_supporto = features.get("Supporto di memoria", "")
    if capacita_totale and tipo_supporto:
        storage = f"{capacita_totale} {tipo_supporto}"
    elif capacita_totale or tipo_supporto:
        storage = capacita_totale if capacita_totale else tipo_supporto
    else:
        # Fallback se non compila le tabelle tecniche
        storage = next((b for b in bullets if ("SSD" in b or "HDD" in b) and "GB" in b), None)

    # Dati Processore
    family = features.get("Famiglia processore", "")
    model = features.get("Modello del processore", "")
    generation = features.get("Generazione del processore", "")

    structured_cpu = f"{family} {model}".strip()
    if generation and structured_cpu:
        structured_cpu += f" ({generation})"

    cpu = structured_cpu if structured_cpu else (
        get_match([CPU_PATTERN], bullet_text_combined) if 'CPU_PATTERN' in globals() else None)

    is_dedicated = True if gpu and 'DEDICATED_GPU_FLAGS' in globals() and any(
        flag in str(gpu).lower() for flag in DEDICATED_GPU_FLAGS) else False

    is_convertible = True if "convertibile" in bullet_text_combined or "2-in-1" in bullet_text_combined else False
    touchscreen = False if "N" in features.get("Touch screen", "N") or  "NO" in features.get("Touch screen", "NO") else True

    # --- MAPPATURA DEL DATAFRAME ---
    final_row = {
        "product_id": features.get("product_id"),
        "Title": features.get("Title"),
        "Images": pic_500x500,
        "Description": bullet_text_combined,
        "Storage": storage,
        "CPU": cpu,
        "GPU": gpu,
        "OS": features.get("Sistema operativo incluso") or features.get("Sistema operativo"),
        "ItemWeight": features.get("Peso"),
        "Resolution": features.get("Risoluzione del display"),
        "RAM": features.get("Memoria Interna"),
        "Length": features.get("Profondità"),
        "Width": features.get("Larghezza"),
        "Height": features.get("Altezza"),
        "DedicatedGPU": is_dedicated,
        "ScreenSize": features.get("Dimensioni schermo") or features.get("Dimensioni diagonale schermo"),
        "Touchscreen": touchscreen,
        "Convertible": is_convertible,

        # --- COLONNE BATTERIA IN ITALIANO ---
        "BatteryCapacity": features.get("Capacità della batteria"),
    }

    return pd.DataFrame([final_row])


# ==========================================
# MAIN
# ==========================================
if __name__ == "__main__":

    # ------------------------------------------------------------------
    # STEP 0 — Load awin catalogue
    # ------------------------------------------------------------------
    print("[0] Loading awin.csv...")
    if not os.path.exists(AWIN_CSV_PATH):
        print(f"[-] Error: '{AWIN_CSV_PATH}' not found. Aborting.")
        exit()

    awin_df = pd.read_csv(AWIN_CSV_PATH)
    print(f"[+] Loaded {len(awin_df)} awin products.")

    # ------------------------------------------------------------------
    # STEP 1 — Read icecat index → build Icecat DataFrame
    # ------------------------------------------------------------------
    print("[1] Gathering laptop data from the index file...")
    if not os.path.exists(INDEX_FILE_PATH):
        print(f"[-] Error: '{INDEX_FILE_PATH}' not found.")
        exit()

    rows_index = []
    with gzip.open(INDEX_FILE_PATH, mode="rt", encoding="utf-8") as f:
        csv_reader = csv.DictReader(f, delimiter="\t")
        for row in csv_reader:
            if row.get("catid") == LAPTOP_CATEGORY_ID:
                parsed_date = datetime.strptime(row.get("Date_Added"), "%Y%m%d%H%M%S")
                if parsed_date >= datetime(2023, 1, 1):
                    rows_index.append({
                        "m_prod_id": row.get("m_prod_id"),
                        "model_name": row.get("prod_id"),
                        "m_supplier_name": row.get("m_supplier_name", ""),
                        "catid": row.get("catid"),
                        "ean_upc": row.get("ean_upc", ""),
                        "path": row.get("path"),
                        "Year": parsed_date.year,
                    })

    Icecat = pd.DataFrame(rows_index)
    print(f"[+] Found {len(Icecat)} laptops in icecat index.")

    Icecat["m_prod_id"] = Icecat["m_prod_id"].apply(clean)
    awin_df["mpn"] = awin_df["merchant_product_id"].apply(clean)

    ice_index = Icecat.set_index("m_prod_id", drop=False)

    # -------------------------
    # BUILD AWIN-ONLY MERGED DATASET
    # -------------------------
    print("[1b] Building awin merged dataset and matching against icecat...")
    rows = []
    matched_queue = []

    for _, a in awin_df.iterrows():
        ice = find_match(a)

        rows.append({
            "awin_mpn": a["mpn"],
            "product_name": a.get("product_name"),
            "price": a.get("search_price"),
            "merchant": a.get("merchant_name"),
            "awin_url": a.get("merchant_deep_link"),
            "matched": ice is not None,
            "icecat_mpn": ice["m_prod_id"] if ice is not None else None,
            "icecat_model": ice["model_name"] if ice is not None else None,
            "icecat_supplier": ice["m_supplier_name"] if ice is not None else None,
            "icecat_catid": ice["catid"] if ice is not None else None,
            "icecat_ean": ice["ean_upc"] if ice is not None else None,
            "path": ice["path"] if ice is not None else None,
        })

        if ice is not None:
            matched_queue.append({
                "m_prod_id": ice["m_prod_id"],
                "path": ice["path"],
                "Year": ice["Year"],
                "awin_row": a,
            })

    merged_df = pd.DataFrame(rows)
    print(f"[+] {merged_df['matched'].sum()} / {len(awin_df)} awin products matched.")

    if not matched_queue:
        print("[-] Nothing to download. Exiting.")
        exit()

    # ------------------------------------------------------------------
    # STEP 2 — Resume: check completed parquet files
    # ------------------------------------------------------------------
    processed_xml_ids = set()
    file_exists = os.path.exists(OUTPUT_PARQUET_PATH)

    if file_exists:
        print("[+] Existing Parquet dataset found. Indexing completed files to resume...")
        try:
            # Legge solo la colonna xml_id per risparmiare memoria
            existing_df = pd.read_parquet(OUTPUT_PARQUET_PATH, columns=["xml_id"])
            processed_xml_ids = set(existing_df["xml_id"].dropna().astype(str))
            print(f"[+] Skipping {len(processed_xml_ids)} already downloaded files.")
        except Exception as e:
            print(f"[-] Could not read existing Parquet for resume: {e}")

    # ------------------------------------------------------------------
    # STEP 3 — HTTP session (anti-ban)
    # ------------------------------------------------------------------
    session = requests.Session()
    session.auth = HTTPBasicAuth(USERNAME, PASSWORD)
    session.headers.update({
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/120.0.0.0 Safari/537.36"
        )
    })
    retries = Retry(total=5, backoff_factor=1, status_forcelist=[500, 502, 503, 504])
    session.mount("https://", HTTPAdapter(max_retries=retries))

    # ------------------------------------------------------------------
    # STEP 4 — Download XML & enrich
    # ------------------------------------------------------------------
    print(f"[2] Processing and downloading to memory queue...")
    processed_count = 0
    new_rows_list = []  # Accumulatore dei nuovi dataframe in memoria

    for item in matched_queue:
        file_name = item["path"].split("/")[-1]

        if file_name in processed_xml_ids:
            continue

        url = f"https://data.icecat.biz/export/freexml/IT/{file_name}"
        success = False
        attempts = 0

        while not success and attempts < 3:
            try:
                response = session.get(url, timeout=15)

                if response.status_code == 200:
                    df_laptop = parse_icecat_xml_with_pandas(response.content)

                    if not df_laptop.empty:
                        awin_row = item["awin_row"]

                        df_laptop["xml_id"] = file_name
                        df_laptop["Year"] = item["Year"]

                        # Awin enrichment
                        df_laptop["awin_mpn"] = awin_row.get("mpn")
                        df_laptop["awin_product_name"] = awin_row.get("product_name")
                        df_laptop["awin_price"] = awin_row.get("search_price")
                        df_laptop["awin_currency"] = awin_row.get("currency")
                        df_laptop["awin_merchant"] = awin_row.get("merchant_name")
                        df_laptop["awin_merchant_id"] = awin_row.get("merchant_id")
                        df_laptop["awin_url"] = awin_row.get("merchant_deep_link")
                        df_laptop["awin_deep_link"] = awaw_row = awin_row.get("aw_deep_link")
                        df_laptop["awin_image_url"] = awin_row.get("aw_image_url")
                        df_laptop["awin_delivery_cost"] = awin_row.get("delivery_cost")

                        cols = ["xml_id"] + [c for c in df_laptop.columns if c != "xml_id"]
                        df_laptop = df_laptop[cols]

                        # Accumula in memoria invece di salvare subito su disco
                        new_rows_list.append(df_laptop)
                        processed_xml_ids.add(file_name)

                        print(
                            f" -> [QUEUED] {processed_count + 1} | {file_name}"
                            f" | Awin: {awin_row.get('product_name', '?')[:50]}"
                        )
                        processed_count += 1

                    success = True
                    time.sleep(random.uniform(0.5, 1.2))

                elif response.status_code == 429:
                    attempts += 1
                    sleep_time = (2 ** attempts) + random.uniform(1, 3)
                    print(f" [!] Rate limited (429). Backing off {sleep_time:.2f}s...")
                    time.sleep(sleep_time)

                elif response.status_code == 404:
                    print(f" [-] 404 Not found: {file_name}")
                    success = True
                else:
                    success = True

            except requests.exceptions.RequestException as e:
                attempts += 1
                print(f" [-] Network error on {file_name}: {e}. Retrying in 5s...")
                time.sleep(5)

    # ------------------------------------------------------------------
    # STEP 5 — Batch Save to Parquet (Ultra fast)
    # ------------------------------------------------------------------
    if new_rows_list:
        print("\n[3] Concatenating new records and saving to Parquet...")
        df_new_batch = pd.concat(new_rows_list, ignore_index=True)

        # Se esiste già un file, uniamo i vecchi dati ai nuovi per non perderli
        if os.path.exists(OUTPUT_PARQUET_PATH):
            df_old = pd.read_parquet(OUTPUT_PARQUET_PATH)
            df_final = pd.concat([df_old, df_new_batch], ignore_index=True)
        else:
            df_final = df_new_batch

        # Creazione cartella se non esiste e salvataggio finale
        os.makedirs(os.path.dirname(OUTPUT_PARQUET_PATH), exist_ok=True)
        df_final.to_parquet(OUTPUT_PARQUET_PATH, index=False, engine="pyarrow")
        print(f"[+] Done! Saved {processed_count} new rows to '{OUTPUT_PARQUET_PATH}'.")
    else:
        print("\n[+] No new rows to save.")