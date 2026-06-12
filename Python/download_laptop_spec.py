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
OUTPUT_CSV_PATH = os.path.join("../data/raw", "laptops_specs_without_store.csv")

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

    # --- NEW: Extract the Pic500x500 attribute ---
    pic_500x500 = product.attrib.get("Pic500x500", "")

    # 1. EXTRACT DICT & TITLE
    features = {
        "product_id": product.findtext("Product_ID") or product.attrib.get("Prod_id"),
        "Title": product.attrib.get("Title", "")
    }

    for pf in product.findall(".//ProductFeature"):
        name_node = pf.find("Feature/Name")
        if name_node is not None:
            name = name_node.attrib.get("Value")
            val = pf.attrib.get("Value")
            if name and val:
                features[name] = val

    # 2. SCAN BULLETPOINTS (DESCRIPTION)
    bullets = [
        bp.attrib.get("Value", "")
        for bp in product.findall(".//BulletPoint") + product.findall(".//GeneratedBulletPoint")
    ]
    bullet_text_combined = " | ".join(bullets)

    def get_match(patterns, text):
        for p in patterns:
            match = p.search(text)
            if match: return match.group(0)
        return None

    gpu = get_match(GPU_PATTERNS, bullet_text_combined)
    match_ram = RAM_PATTERN.search(bullet_text_combined)
    ram = match_ram.group(0) if match_ram else None
    storage = next((b for b in bullets if ("SSD" in b or "HDD" in b) and "GB" in b), None)

    # 3. DERIVE COMPLEX FIELDS
    family = features.get("Processor family", "")
    model = features.get("Processor model", "")
    generation = features.get("Processor generation", "")

    structured_cpu = f"{family} {model}".strip()
    if generation and structured_cpu:
        structured_cpu += f" ({generation})"

    cpu = structured_cpu if structured_cpu else get_match([CPU_PATTERN], bullet_text_combined)

    is_dedicated = "Yes" if any(flag in str(gpu).lower() for flag in DEDICATED_GPU_FLAGS) else "No"
    is_convertible = "Yes" if "convertible" in str(features.get("Form factor", "")).lower() else "No"

    # 4. BUILD FINAL ROW & DATAFRAME
    final_row = {
        "product_id": features.get("product_id"),
        "Title": features.get("Title"),
        "Images": pic_500x500,  # <--- NEW FIELD MAPPED HERE
        "Description": bullet_text_combined,
        "Storage": storage,
        "CPU": cpu,
        "GPU": gpu,
        "OS": features.get("Operating system installed") or features.get("Operating system"),
        "ItemWeight": features.get("Weight"),
        "Resolution": features.get("Display resolution"),
        "RAM": ram,
        "Length": features.get("Depth"),
        "Width": features.get("Width"),
        "Height": features.get("Height"),
        "DedicatedGPU": is_dedicated,
        "ScreenSize": features.get("Display diagonal"),
        "Touchscreen": features.get("Touchscreen"),
        "Convertible": is_convertible
    }

    return pd.DataFrame([final_row])

# --- MAIN DOWNLOAD EXECUTION ---
if __name__ == "__main__":
    print("[1] Gathering laptop data from the index file...")

    if not os.path.exists(INDEX_FILE_PATH):
        print(f"[-] Error: '{INDEX_FILE_PATH}' not found.")
        exit()

    laptop_queue = []
    with gzip.open(INDEX_FILE_PATH, mode="rt", encoding="utf-8") as f:
        csv_reader = csv.DictReader(f, delimiter="\t")
        for row in csv_reader:
            if row.get("catid") == LAPTOP_CATEGORY_ID:
                parsed_date = datetime.strptime(row.get("Date_Added"), "%Y%m%d%H%M%S")
                if parsed_date >= datetime(2023, 1, 1):
                    laptop_queue.append({
                        "id": row.get("product_id"),
                        "product_id": row.get("model_name"),
                        "path": row.get("path"),
                        "Year": parsed_date.year
                    })

    print(f"[+] Found {len(laptop_queue)} laptops in index.")

    # ==========================================
    # FILE TRACKING (RESUME CAPABILITY)
    # ==========================================
    processed_xml_ids = set()
    file_exists = os.path.exists(OUTPUT_CSV_PATH)

    if file_exists:
        print("[+] Existing dataset found. Indexing completed files to resume...")
        try:
            existing_df = pd.read_csv(OUTPUT_CSV_PATH, usecols=["xml_id"])
            processed_xml_ids = set(existing_df["xml_id"].dropna().astype(str))
            print(f"[+] Skipping {len(processed_xml_ids)} already downloaded files.")
        except ValueError:
            print("[-] 'xml_id' column not found in existing CSV. It will be added.")
        except Exception as e:
            print(f"[-] Could not read existing CSV for resume: {e}")

    # ==========================================
    # ANTI-BAN: ROBUST SESSION CONFIGURATION
    # ==========================================
    session = requests.Session()
    session.auth = HTTPBasicAuth(USERNAME, PASSWORD)
    session.headers.update({
        # Makes your script look like a normal web browser instead of a Python bot
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    })

    # Auto-retry on server-side hiccups without crashing your script
    retries = Retry(total=5, backoff_factor=1, status_forcelist=[500, 502, 503, 504])
    session.mount("https://", HTTPAdapter(max_retries=retries))

    print(f"[2] Processing and building '{OUTPUT_CSV_PATH}' directly...")
    processed_count = 0

    for item in laptop_queue:
        file_name = item["path"].split("/")[-1]

        # Skip if already downloaded
        if file_name in processed_xml_ids:
            continue

        url = f"https://data.icecat.biz/export/freexml/INT/{file_name}"
        success = False
        attempts = 0

        while not success and attempts < 3:
            try:
                response = session.get(url, timeout=15)

                if response.status_code == 200:
                    df_laptop = parse_icecat_xml_with_pandas(response.content)

                    if not df_laptop.empty:
                        df_laptop["xml_id"] = file_name
                        df_laptop["product_id"] = df_laptop["product_id"].fillna(item["product_id"])
                        df_laptop["Year"] = item["Year"]
                        # Reorder columns to put xml_id at the front
                        cols = df_laptop.columns.tolist()
                        cols = ["xml_id"] + [c for c in cols if c != "xml_id"]
                        df_laptop = df_laptop[cols]

                        df_laptop.to_csv(
                            OUTPUT_CSV_PATH,
                            mode='a',
                            header=not file_exists,
                            index=False
                        )
                        file_exists = True
                        processed_xml_ids.add(file_name)

                        print(
                            f" -> [SAVED] {processed_count + 1} | File: {file_name} | Laptop ID: {df_laptop.at[0, 'product_id']}")
                        processed_count += 1

                    success = True

                    # ANTI-BAN: JITTER (Sleep a random amount between 0.5 and 1.2 seconds)
                    # This is the most important line to prevent a ban.
                    time.sleep(random.uniform(0.5, 1.2))

                elif response.status_code == 429:
                    attempts += 1
                    # ANTI-BAN: EXPONENTIAL BACKOFF (If caught, wait longer and longer)
                    sleep_time = (2 ** attempts) + random.uniform(1, 3)
                    print(f" [!] Rate limited (429). Backing off for {sleep_time:.2f} seconds...")
                    time.sleep(sleep_time)

                elif response.status_code == 404:
                    success = True

                else:
                    print(f" [-] Unexpected status {response.status_code} for {file_name}")
                    success = True

            except requests.exceptions.RequestException as e:
                attempts += 1
                print(f" [-] Network error processing {file_name}: {e}. Retrying in 5s...")
                time.sleep(5)

    print(f"\n[+] Success! Processed {processed_count} new rows.")