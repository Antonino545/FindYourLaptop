import gzip
import os
import re
import time
import requests
import xml.etree.ElementTree as ET
import pandas as pd
from requests.auth import HTTPBasicAuth
from datetime import datetime
# --- CONFIGURATION ---
USERNAME = "antonino54"
PASSWORD = "aBri@rMV1wV@0C"
LAPTOP_CATEGORY_ID = "151"

# File paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_FILE_PATH = os.path.join(BASE_DIR, "files.index.csv.gz")
OUTPUT_CSV_PATH = os.path.join(BASE_DIR, "laptops_dataset.csv")


def parse_icecat_xml_with_pandas(xml_content):
    """
    Your exact pandas solver, modified only to read from memory
    instead of a local file.
    """
    # =========================
    # 1. LOAD XML (From memory)
    # =========================
    try:
        root = ET.fromstring(xml_content)
    except ET.ParseError:
        return pd.DataFrame()

    product = root.find(".//Product")

    row = {}

    row["product_id"] = product.findtext("Product_ID")

    # =========================
    # 2. PRODUCTFEATURE → FLAT COLUMNS
    # =========================
    for pf in product.findall(".//ProductFeature"):

        feature_node = pf.find("Feature/Name")
        if feature_node is None:
            continue

        feature_name = feature_node.attrib.get("Value")
        value = pf.attrib.get("Value")

        if feature_name and value:
            row[feature_name] = value

    # =========================
    # 3. REGEX PATTERNS
    # =========================
    gpu_patterns = [
        r"(NVIDIA\s+GeForce\s+RTX\s*\d{3,4})",
        r"(RTX\s*\d{3,4})",
        r"(GTX\s*\d{3,4})",
        r"(AMD\s+Radeon\s+RX\s*\d{3,4})",
        r"(Intel\s+Iris\s+Xe)",
        r"(Intel\s+Arc)",
        r"(NVIDIA\s+[A-Za-z0-9\s]*\d*\s*GB)"
    ]

    cpu_pattern = r"(Intel\s+Core\s+Ultra\s*\d*|Intel\s+Core\s+i[3579]\s*\d{4,5}[A-Z]*|AMD\s+Ryzen\s+[3579]\s*\d{4,5}[A-Z]*)"
    ram_pattern = r"(\d+\s*GB\s*DDR[34]?|\d+\s*GB)"

    # =========================
    # 4. SCAN BULLETPOINTS
    # =========================
    def find_match(patterns, text):
        for p in patterns:
            m = re.search(p, text, re.IGNORECASE)
            if m:
                return m.group(0)
        return None

    gpu = None
    cpu = None
    ram = None
    storage = None

    bullet_nodes = product.findall(".//BulletPoint") + product.findall(".//GeneratedBulletPoint")

    for bp in bullet_nodes:
        text = bp.attrib.get("Value", "")

        if not gpu:
            gpu = find_match(gpu_patterns, text)

        if not cpu:
            cpu = find_match([cpu_pattern], text)

        if not ram:
            m = re.search(ram_pattern, text)
            if m:
                ram = m.group(0)

        if not storage:
            if "SSD" in text or "GB" in text:
                if "SSD" in text or "HDD" in text:
                    storage = text

    # =========================
    # 5. CPU BUILDER (STRUCTURED)
    # =========================
    def build_cpu(r):
        family = r.get("Processor family", "")
        generation = r.get("Processor generation", "")
        model = r.get("Processor model", "")

        cpu = ""

        if family:
            cpu += str(family)

        if model:
            cpu += " " + str(model)

        cpu = cpu.strip()

        if generation:
            cpu += f" ({generation})"

        return cpu if cpu else None

    # =========================
    # 6. FINAL FIELDS
    # =========================
    df = pd.DataFrame([row])

    df["CPU"] = df.apply(build_cpu, axis=1)

    # fallback CPU from bulletpoints
    df["CPU"] = df["CPU"].fillna(cpu)

    df["GPU"] = gpu
    df["RAM"] = ram
    df["Storage"] = storage

    # =========================
    # 7. STANDARDIZED OUTPUT SCHEMA
    # =========================
    final_cols = [
        "product_id",
        "CPU",
        "GPU",
        "RAM",
        "Storage",
        "Operating system",
        "Display diagonal",
        "Display resolution",
        "Weight",
        "Width",
        "Depth",
        "Height",
        "Touchscreen"
    ]

    df_final = df.reindex(columns=[c for c in final_cols if c in df.columns])

    # =========================
    # 8. CLEAN COLUMN NAMES
    # =========================
    df_final.columns = [c.replace(" ", "_") for c in df_final.columns]

    # =========================
    # 9. OUTPUT
    # =========================
    return df_final


# --- MAIN DOWNLOAD EXECUTION ---
if __name__ == "__main__":
    print("[1] Gathering laptop data from the index file...")

    if not os.path.exists(INDEX_FILE_PATH):
        print(f"[-] Error: '{INDEX_FILE_PATH}' not found.")
        exit()

    import csv

    laptop_queue = []
    with gzip.open(INDEX_FILE_PATH, mode="rt", encoding="utf-8") as f:
        csv_reader = csv.DictReader(f, delimiter="\t")
        # laptop piu recenti dal 2023 in poi, per test

        for row in csv_reader:
            if row.get("catid") == LAPTOP_CATEGORY_ID:
                parsed_date = datetime.strptime(row.get("Date_Added"), "%Y%m%d%H%M%S")

                # 3. Compare it against your target date
                if parsed_date >= datetime(2023, 1, 1):

                    laptop_queue.append({
                        "id": row.get("product_id"),
                        "product_id": row.get("model_name"),
                        "path": row.get("path"),
                    })

    print(f"[+] Found {len(laptop_queue)} laptops to process.")

    file_exists = os.path.exists(OUTPUT_CSV_PATH)

    print(f"[2] Processing and building '{OUTPUT_CSV_PATH}' directly...")
    processed_count = 0
    TEST_LIMIT = 1  # Remove or change this once you verify functionality

    for item in laptop_queue:
        if processed_count >= TEST_LIMIT:
            break

        file_name = item["path"].split("/")[-1]
        url = f"https://data.icecat.biz/export/freexml/INT/{file_name}"

        try:
            response = requests.get(
                url, auth=HTTPBasicAuth(USERNAME, PASSWORD), timeout=10
            )

            if response.status_code == 200:
                # Use your pandas solver on the downloaded bytes

                df_laptop = parse_icecat_xml_with_pandas(response.content)
                if not df_laptop.empty:
                    # Fallback if product_id is missing from XML
                    df_laptop["product_id"] = df_laptop["product_id"].fillna(item["product_id"])


                    # =========================
                    # 9. OUTPUT
                    # =========================
                    # Append DataFrame directly to CSV
                    df_laptop.to_csv(
                        OUTPUT_CSV_PATH,
                        mode='a',
                        header=not file_exists,
                        index=False
                    )
                    file_exists = True  # Ensure headers are only written once

                    print(f" -> [SAVED] Laptop ID {df_laptop.at[0, 'product_id']} written to CSV via Pandas.")
                    processed_count += 1

                    time.sleep(0.5)  # Rate limiting

            elif response.status_code == 404:
                continue

        except Exception as e:
            print(f" [-] Error processing {file_name}: {e}")
            time.sleep(2)

    print(f"\n[+] Success! Processed {processed_count} rows using the Pandas solver.")