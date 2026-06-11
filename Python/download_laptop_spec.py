import csv
import gzip
import os
import time
import xml.etree.ElementTree as ET
import requests
from requests.auth import HTTPBasicAuth

# --- CONFIGURATION ---
USERNAME = "antonino54"
PASSWORD = "aBri@rMV1wV@0C"  # Enter your Icecat password here
LAPTOP_CATEGORY_ID = "151"

# File paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_FILE_PATH = os.path.join(BASE_DIR, "files.index.csv.gz")
OUTPUT_CSV_PATH = os.path.join(BASE_DIR, "laptops_dataset.csv")

# Defining the columns for your clean dataset
CSV_HEADERS = [
    "icecat_id",
    "brand",
    "mpn",
    "product_name",
    "processor_family",
    "processor_model",
    "ram_gb",
    "ram_type",
    "storage_gb",
    "storage_type",
    "screen_size",
    "screen_resolution",
    "graphics_card",
    "os_installed",
    "image_url",
]


def parse_xml_specs(xml_content):
    """Parses XML data from memory and extracts key laptop specifications"""
    try:
        root = ET.fromstring(xml_content)
    except ET.ParseError:
        return None

    # Target specific English feature names used by Icecat
    target_features = {
        "Processor family": "processor_family",
        "Processor model": "processor_model",
        "Internal memory": "ram_gb",
        "Internal memory type": "ram_type",
        "Total storage capacity": "storage_gb",
        "Storage media": "storage_type",
        "Display diagonal": "screen_size",
        "Display resolution": "screen_resolution",
        "On-board graphics card model": "graphics_card",
        "Operating system installed": "os_installed",
    }

    # Initialize spec dictionary with None values
    specs = {v: None for v in target_features.values()}

    # Look through the Product Features sections
    for feature in root.findall(".//ProductFeature"):
        # Get the English name of the feature
        name_node = feature.find("./Feature/Name")
        if name_node is not None and name_node.get("Value") in target_features:
            key_name = target_features[name_node.get("Value")]

            # Get the readable presentation value (e.g., "16 GB" or "Intel Core i7")
            val_node = feature.find("./PresentationValue")
            if val_node is not None:
                specs[key_name] = val_node.get("Value")

    return specs


# --- MAIN EXECUTION ---
print("[1] Gathering laptop data from the index file...")

if not os.path.exists(INDEX_FILE_PATH):
    print(f"[-] Error: '{INDEX_FILE_PATH}' not found. Download it via curl first.")
    exit()

laptop_queue = []
with gzip.open(INDEX_FILE_PATH, mode="rt", encoding="utf-8") as f:
    csv_reader = csv.DictReader(f, delimiter="\t")
    for row in csv_reader:
        if row.get("catid") == LAPTOP_CATEGORY_ID:
            laptop_queue.append(
                {
                    "id": row.get("product_id"),
                    "path": row.get("path"),
                    "mpn": row.get("prod_id"),
                    "brand": row.get("m_supplier_name"),
                    "name": row.get("model_name"),
                    "image": row.get("high_pic"),
                }
            )

print(f"[+] Found {len(laptop_queue)} laptops to process.")

# Check if we need to write headers (only if file is new)
file_exists = os.path.exists(OUTPUT_CSV_PATH)

print(f"[2] Processing and building '{OUTPUT_CSV_PATH}' directly...")
processed_count = 0
TEST_LIMIT = 30  # Change or remove this limit once you verify it runs smoothly

with open(OUTPUT_CSV_PATH, mode="a", newline="", encoding="utf-8") as csv_file:
    writer = csv.DictWriter(csv_file, fieldnames=CSV_HEADERS)
    if not file_exists:
        writer.writeheader()

    for item in laptop_queue:
        if processed_count >= TEST_LIMIT:
            break

        # Clean URL structure to pull directly from the global repository
        file_name = item["path"].split("/")[-1]
        url = f"https://data.icecat.biz/export/freexml/INT/{file_name}"

        try:
            response = requests.get(
                url, auth=HTTPBasicAuth(USERNAME, PASSWORD), timeout=10
            )

            if response.status_code == 200:
                # Parse the XML bytes directly out of memory
                tech_specs = parse_xml_specs(response.content)

                if tech_specs:
                    # Merge data from the index and the live XML file
                    row_data = {
                        "icecat_id": item["id"],
                        "brand": item["brand"],
                        "mpn": item["mpn"],
                        "product_name": item["name"],
                        "image_url": item["image"],
                        **tech_specs,
                    }
                    writer.writerow(row_data)
                    print(
                        f" -> [SAVED] {item['brand']} {item['mpn']} added to CSV."
                    )
                    processed_count += 1

                    # Anti-ban safety rate limit delay
                    time.sleep(0.5)

            elif response.status_code == 404:
                continue

        except Exception as e:
            print(f" [-] Network error for {file_name}: {e}")
            time.sleep(2)

print(
    f"\n[+] Success! Your flat CSV dataset has been updated with {processed_count} rows."
)