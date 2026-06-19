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
from dotenv import load_dotenv

# --- CONFIGURATION ---
USERNAME = "antonino54"
load_dotenv()

PASSWORD = os.getenv("ICECAT_PASSWORD")
if not PASSWORD:
    raise ValueError("ICECAT_PASSWORD non trovata nel file .env")

LAPTOP_CATEGORY_ID = "151"

# File paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_FILE_PATH = os.path.join(BASE_DIR, "files.index.csv.gz")
AWIN_CSV_PATH = os.path.join("../data/raw", "Acer.csv")
OUTPUT_PARQUET_PATH = os.path.join("../data/raw", "laptops_specs_multiple_stores.parquet")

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

ACER_MODEL_REGEX = re.compile(r'\b([A-Z0-9]{3,8})-([A-Z0-9]{2,6})\b', re.IGNORECASE)
DEDICATED_GPU_FLAGS = ["rtx", "gtx", "radeon rx", "geforce", "quadro", "a-series"]


# -------------------------
# CLEANING & OVERRIDE FUNCTIONS
# -------------------------
def clean(x):
    return str(x).upper().strip().replace(" ", "")


def clean_alphanumeric(x):
    return re.sub(r'[^A-Z0-9]', '', str(x).upper().strip())


def safe(x):
    return str(x) if pd.notna(x) else ""


def extract_overrides_from_title(title):
    """Estrae RAM, Storage e GPU direttamente dal titolo Awin."""
    title_upper = str(title).upper()

    ram_m = re.search(r'\b(\d{1,3})\s*GB\b(?!\s*(?:SSD|HDD|NVME))', title_upper)
    ram = f"{ram_m.group(1)} GB" if ram_m else None

    storage_m = re.search(r'\b(\d{1,4})\s*(GB|TB)\s*(?:SSD|PCI[E\-]|NVME)\b', title_upper)
    if not storage_m:
        storage_m = re.search(r'\b(\d{1,2})\s*TB\b', title_upper)

    storage = None
    if storage_m:
        unit = storage_m.group(2) if len(storage_m.groups()) > 1 else "TB"
        storage = f"{storage_m.group(1)} {unit} SSD"

    gpu = None
    for p in GPU_PATTERNS:
        g_m = p.search(title_upper)
        if g_m:
            gpu = g_m.group(0)
            break

    return {"ram": ram, "storage": storage, "gpu": gpu}


STOPWORDS = {
}

Icecat = pd.DataFrame()
ice_index_mpn = pd.DataFrame()
ice_index_alpha = {}
ice_index_ean = {}


# -------------------------
# SMART SEARCH ENGINE
# -------------------------
def find_match(awin_row):
    raw_mpn = str(awin_row.get("merchant_product_id", awin_row.get("mpn", ""))).strip().upper()
    raw_ean = str(awin_row.get("ean", "")).strip()
    title = safe(awin_row.get("product_name", "")).upper()

    mpn_cleaned = clean(raw_mpn)
    mpn_alpha = clean_alphanumeric(raw_mpn)

    if raw_ean and raw_ean != "NAN" and raw_ean in ice_index_ean:
        return ice_index_ean[raw_ean]

    if mpn_cleaned in ice_index_mpn.index:
        match = ice_index_mpn.loc[mpn_cleaned]
        if isinstance(match, pd.DataFrame):
            return match.iloc[0]
        return match

    if mpn_alpha in ice_index_alpha:
        return ice_index_alpha[mpn_alpha]

    if "." in raw_mpn:
        parts = [p for p in raw_mpn.split(".") if len(p) >= 4]
        for part in parts:
            cand = Icecat[Icecat["m_prod_id_alpha"].str.contains(f"^{part}|{part}$", na=False)]
            if not cand.empty:
                return cand.iloc[0]

    if title:
        acer_matches = ACER_MODEL_REGEX.findall(title)
        for prefix, suffix in acer_matches:
            core_model = f"{prefix}-{suffix}"
            core_alpha = clean_alphanumeric(core_model)

            cand_exact = Icecat[Icecat["model_name_alpha"] == core_alpha]
            if not cand_exact.empty: return cand_exact.iloc[0]

            cand_mpn = Icecat[Icecat["m_prod_id_alpha"].str.contains(core_alpha, na=False)]
            if not cand_mpn.empty: return cand_mpn.iloc[0]

            short_suffix = suffix[:2]
            cand_fuzzy = Icecat[
                (Icecat["model_name"].str.contains(prefix, case=False, na=False)) &
                (Icecat["model_name"].str.contains(short_suffix, case=False, na=False))
                ]
            if not cand_fuzzy.empty: return cand_fuzzy.iloc[0]

    return None


# ==========================================
# XML PARSING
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

    for pf in product.findall(".//ProductFeature"):
        name_node = pf.find("Feature/Name")
        if name_node is not None:
            name = name_node.attrib.get("Value")
            val = pf.attrib.get("Value")
            if name and val: features[name] = val

    bullets = [bp.attrib.get("Value", "") for bp in
               product.findall(".//BulletPoint") + product.findall(".//GeneratedBulletPoint")]
    bullet_text_combined = " | ".join(bullets)

    def get_match(patterns, text):
        for p in patterns:
            m = p.search(text)
            if m: return m.group(0)
        return None

    gpu = get_match(GPU_PATTERNS, bullet_text_combined)

    capacita_totale = features.get("Capacità totale di archiviazione", "")
    tipo_supporto = features.get("Supporto di memoria", "")
    if capacita_totale and tipo_supporto:
        storage = f"{capacita_totale} {tipo_supporto}"
    elif capacita_totale or tipo_supporto:
        storage = capacita_totale if capacita_totale else tipo_supporto
    else:
        storage = next((b for b in bullets if ("SSD" in b or "HDD" in b) and "GB" in b), None)

    family = features.get("Famiglia processore", "")
    model = features.get("Modello del processore", "")
    generation = features.get("Generazione del processore", "")
    structured_cpu = f"{family} {model}".strip()
    if generation and structured_cpu: structured_cpu += f" ({generation})"
    cpu = structured_cpu if structured_cpu else get_match([CPU_PATTERN], bullet_text_combined)

    is_dedicated = True if gpu and any(flag in str(gpu).lower() for flag in DEDICATED_GPU_FLAGS) else False
    is_convertible = True if "convertibile" in bullet_text_combined.lower() or "2-in-1" in bullet_text_combined.lower() else False
    touchscreen = False if "N" in features.get("Touch screen", "N") or "NO" in features.get("Touch screen",
                                                                                            "NO") else True

    final_row = {
        "product_id": features.get("product_id"),
        "Title": features.get("Title"),
        "Images": pic_500x500,  # Verrà sovrascritta con merchant_image_url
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
        "BatteryCapacity": features.get("Capacità della batteria"),
    }
    return pd.DataFrame([final_row])


# ==========================================
# MAIN EXECUTION
# ==========================================
if __name__ == "__main__":

    print("[0] Loading awin.csv...")
    if not os.path.exists(AWIN_CSV_PATH):
        print(f"[-] Error: '{AWIN_CSV_PATH}' not found. Aborting.")
        exit()

    awin_df = pd.read_csv(AWIN_CSV_PATH)
    print(f"[+] Loaded {len(awin_df)} awin products.")

    print("[1] Gathering laptop data from the icecat index file...")
    if not os.path.exists(INDEX_FILE_PATH):
        print(f"[-] Error: '{INDEX_FILE_PATH}' not found.")
        exit()

    rows_index = []
    with gzip.open(INDEX_FILE_PATH, mode="rt", encoding="utf-8") as f:
        csv_reader = csv.DictReader(f, delimiter="\t")
        for row in csv_reader:
            if row.get("catid") == LAPTOP_CATEGORY_ID:
                try:
                    year_val = datetime.strptime(row.get("Date_Added"), "%Y%m%d%H%M%S").year
                except Exception:
                    year_val = 2023

                rows_index.append({
                    "m_prod_id": row.get("m_prod_id"),
                    "model_name": row.get("model_name"),
                    "m_supplier_name": row.get("m_supplier_name", ""),
                    "ean_upc": row.get("ean_upc", ""),
                    "path": row.get("path"),
                    "Year": year_val,
                })

    Icecat = pd.DataFrame(rows_index)
    print(f"[+] Found {len(Icecat)} laptops in icecat index.")

    Icecat["m_prod_id_clean"] = Icecat["m_prod_id"].apply(clean)
    Icecat["m_prod_id_alpha"] = Icecat["m_prod_id"].apply(clean_alphanumeric)
    Icecat["model_name_alpha"] = Icecat["model_name"].apply(clean_alphanumeric)

    ice_index_mpn = Icecat.set_index("m_prod_id_clean", drop=False)
    ice_index_alpha = Icecat.drop_duplicates(subset=["m_prod_id_alpha"]).set_index("m_prod_id_alpha").to_dict(
        orient="index")
    ice_ean_df = Icecat[Icecat["ean_upc"].str.strip() != ""]
    ice_index_ean = ice_ean_df.drop_duplicates(subset=["ean_upc"]).set_index("ean_upc").to_dict(orient="index")

    print("[1b] Building awin merged dataset and matching against icecat...")
    matched_queue = []
    unmatched_queue = []

    for _, a in awin_df.iterrows():
        ice = find_match(a)

        if ice is not None:
            matched_queue.append({
                "m_prod_id": ice["m_prod_id"],
                "path": ice["path"],
                "Year": ice["Year"],
                "awin_row": a,
            })
        else:
            unmatched_queue.append(a)
            mpn_err = a.get("merchant_product_id", a.get("mpn", "N/A"))
            print(f" [!] Nessun match Icecat trovato per MPN: {mpn_err} | Nome: {a.get('product_name')[:50]}")

    print(f"\n[+] RISULTATO MATCHING: {len(matched_queue)} Icecat | {len(unmatched_queue)} Solo Awin.")

    processed_awin_mpns = set()
    if os.path.exists(OUTPUT_PARQUET_PATH):
        try:
            existing_df = pd.read_parquet(OUTPUT_PARQUET_PATH)
            if "awin_mpn" in existing_df.columns:
                processed_awin_mpns = set(existing_df["awin_mpn"].dropna().astype(str))
            print(f"[+] File Parquet esistente. Salto {len(processed_awin_mpns)} prodotti Awin già elaborati.")
        except Exception as e:
            pass

    session = requests.Session()
    session.auth = HTTPBasicAuth(USERNAME, PASSWORD)
    session.headers.update({"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"})
    session.mount("https://",
                  HTTPAdapter(max_retries=Retry(total=5, backoff_factor=1, status_forcelist=[500, 502, 503, 504])))

    print(f"\n[2] Elaborazione e download dei dati XML in memoria...")
    processed_count = 0
    new_rows_list = []
    xml_memory_cache = {}

    # --- PROCESS MATCHED (ICECAT) LAPTOPS ---
    for item in matched_queue:
        awin_row = item["awin_row"]
        awin_mpn = str(awin_row.get("merchant_product_id", awin_row.get("mpn", "")))

        if awin_mpn in processed_awin_mpns: continue

        file_name = str(item["path"]).split("/")[-1]
        df_laptop_base = None

        if file_name in xml_memory_cache:
            print(
                f" [~] Clone in memoria per XML: {file_name} -> Riga creata per: {awin_row.get('product_name', '?')[:35]}")
            df_laptop_base = xml_memory_cache[file_name].copy()
        else:
            url = f"https://data.icecat.biz/export/freexml/IT/{file_name}"
            success, attempts = False, 0
            while not success and attempts < 3:
                try:
                    response = session.get(url, timeout=15)
                    if response.status_code == 200:
                        df_parsed = parse_icecat_xml_with_pandas(response.content)
                        if not df_parsed.empty:
                            df_parsed["xml_id"] = file_name
                            df_parsed["Year"] = item["Year"]
                            xml_memory_cache[file_name] = df_parsed.copy()
                            df_laptop_base = df_parsed.copy()
                            print(f" -> [SCARICATO] {file_name} | {awin_row.get('product_name', '?')[:35]}")
                        else:
                            print(f" [!] XML Vuoto o non valido: {file_name}")
                        success = True
                        time.sleep(random.uniform(0.5, 1.2))
                    elif response.status_code == 429:
                        attempts += 1
                        time.sleep((2 ** attempts) + random.uniform(1, 3))
                    else:
                        success = True
                except requests.exceptions.RequestException:
                    attempts += 1
                    time.sleep(5)

        if df_laptop_base is not None and not df_laptop_base.empty:
            df_final_row = df_laptop_base.copy()

            awin_title = awin_row.get("product_name", "")
            overrides = extract_overrides_from_title(awin_title)

            # Applica Overrides
            if overrides["ram"]: df_final_row["RAM"] = overrides["ram"]
            if overrides["storage"]: df_final_row["Storage"] = overrides["storage"]
            if overrides["gpu"]: df_final_row["GPU"] = overrides["gpu"]

            # --- FORZA L'IMMAGINE AWIN ---
            awin_image = awin_row.get("merchant_image_url")
            if pd.notna(awin_image) and str(awin_image).strip() != "":
                df_final_row["Images"] = str(awin_image).strip()

            df_final_row["awin_ean"] = awin_row.get("ean")
            df_final_row["awin_mpn"] = awin_mpn
            df_final_row["awin_product_name"] = awin_title
            df_final_row["awin_price"] = awin_row.get("search_price")
            df_final_row["awin_old_price"]= awin_row.get("product_price_old")
            df_final_row["awin_currency"] = awin_row.get("currency")
            df_final_row["awin_url"] = awin_row.get("aw_deep_link")
            df_final_row["awin_delivery_cost"] = awin_row.get("delivery_cost")
            df_final_row["awin_merchant"] = awin_row.get("merchant_name")

            cols = ["xml_id"] + [c for c in df_final_row.columns if c != "xml_id"]
            new_rows_list.append(df_final_row[cols])
            processed_awin_mpns.add(awin_mpn)
            processed_count += 1

    # --- PROCESS UNMATCHED (ONLY AWIN) LAPTOPS ---
    if unmatched_queue:
        print(f"\n[2b] Recupero portatili senza Icecat usando il titolo Awin...")
        for awin_row in unmatched_queue:
            awin_mpn = str(awin_row.get("merchant_product_id", awin_row.get("mpn", "")))

            if awin_mpn in processed_awin_mpns: continue

            awin_title = awin_row.get("product_name", "")
            awin_image = awin_row.get("merchant_image_url")

            # Creiamo la riga usando merchant_image_url per "Images"
            df_final_row = pd.DataFrame([{
                "xml_id": "NO_ICECAT",
                "Year": None,
                "product_id": awin_mpn,
                "Title": awin_title,
                "Images": str(awin_image).strip() if pd.notna(awin_image) and str(awin_image).strip() != "" else None,
                "Description": awin_title,
                "Storage": None,
                "CPU": None,
                "GPU": None,
                "OS": None,
                "ItemWeight": None,
                "Resolution": None,
                "RAM": None,
                "Length": None,
                "Width": None,
                "Height": None,
                "DedicatedGPU": None,
                "ScreenSize": None,
                "Touchscreen": None,
                "Convertible": None,
                "BatteryCapacity": None
            }])

            df_final_row.at[0, "awin_ean"] = awin_row.get("ean")
            df_final_row.at[0, "awin_mpn"] = awin_mpn
            df_final_row.at[0, "awin_product_name"] = awin_title
            df_final_row.at[0, "awin_price"] = awin_row.get("search_price")
            df_final_row.at[0, "awin_old_price"] = awin_row.get("product_price_old")
            df_final_row.at[0, "awin_currency"] = awin_row.get("currency")
            df_final_row.at[0, "awin_url"] = awin_row.get("merchant_deep_link", awin_row.get("aw_deep_link"))
            df_final_row.at[0, "awin_delivery_cost"] = awin_row.get("delivery_cost")
            df_final_row.at[0, "awin_merchant"] = awin_row.get("merchant_name")

            cols = ["xml_id"] + [c for c in df_final_row.columns if c != "xml_id"]
            new_rows_list.append(df_final_row[cols])
            processed_awin_mpns.add(awin_mpn)
            processed_count += 1
            print(f" -> [SOLO AWIN] Aggiunto usando estrazione titolo: {awin_mpn} | {awin_title[:35]}")

    # --- FINAL SAVE ---
    if new_rows_list:
        print("\n[3] Salvataggio dei dati in Parquet...")
        df_new_batch = pd.concat(new_rows_list, ignore_index=True)

        if os.path.exists(OUTPUT_PARQUET_PATH):
            df_old = pd.read_parquet(OUTPUT_PARQUET_PATH)
            df_old = df_old[~df_old["awin_mpn"].isin(df_new_batch["awin_mpn"])]
            df_final = pd.concat([df_old, df_new_batch], ignore_index=True)
        else:
            df_final = df_new_batch

        os.makedirs(os.path.dirname(OUTPUT_PARQUET_PATH), exist_ok=True)
        df_final.to_parquet(OUTPUT_PARQUET_PATH, index=False, engine="pyarrow")

        csv_path = OUTPUT_PARQUET_PATH.replace(".parquet", ".csv")
        df_final.to_csv(csv_path, index=False)

        print(
            f"[+] Operazione completata. Salvate/Aggiornate {processed_count} specifiche in '{OUTPUT_PARQUET_PATH}' e in CSV.")
    else:
        print("\n[+] Nessuna nuova riga da salvare.")