import os
import gzip
import csv
import requests
from requests.auth import HTTPBasicAuth

# 1. Configura le tue credenziali Icecat
USERNAME = "antonino54"
PASSWORD = "aBri@rMV1wV@0C"
# Global Icecat Category ID for Notebooks/Laptops is '251'
LAPTOP_CATEGORY_ID = "151"

# File names and local paths
INDEX_FILE = "files.index.csv.gz"
DOWNLOAD_FOLDER = "laptop_datasheets"

# Automatically handle paths relative to this script's location on macOS
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_FILE_PATH = os.path.join(BASE_DIR, INDEX_FILE)
DOWNLOAD_FOLDER_PATH = os.path.join(BASE_DIR, DOWNLOAD_FOLDER)

# Create the output directory if it doesn't exist
if not os.path.exists(DOWNLOAD_FOLDER_PATH):
    os.makedirs(DOWNLOAD_FOLDER_PATH)

print("[1] Analyzing the index file to isolate Laptops...")

# Verify the index file exists before proceeding
if not os.path.exists(INDEX_FILE_PATH):
    print(
        f"[-] Error: The file '{INDEX_FILE}' was not found at {INDEX_FILE_PATH}."
    )
    print("[-] Please download it first using curl or wget.")
    exit()

laptop_products_list = []

# Open the compressed gzip index file safely with UTF-8 encoding
with gzip.open(INDEX_FILE_PATH, mode="rt", encoding="utf-8") as f:
    # Icecat export files use tabs (\t) as column delimiters
    csv_reader = csv.DictReader(f, delimiter="\t")

    for row in csv_reader:
        # Extract fields using the exact Icecat header mappings
        category = row.get("catid")
        path = row.get("path")
        mpn = row.get("prod_id")
        brand = row.get("m_supplier_name")

        # Filter and collect only laptop entries
        if category == LAPTOP_CATEGORY_ID:
            laptop_products_list.append(
                {"path": path, "mpn": mpn, "brand": brand}
            )

print(
    f"[+] Success! Found a total of {len(laptop_products_list)} laptops in the index file."
)

if len(laptop_products_list) == 0:
    print(
        "[-] No laptops found. Please check if your index file is correct or verify the category ID."
    )
    exit()

# --- CONTROLLED DOWNLOADS SECTION ---
print(
    f"[2] Starting download of XML files into '{DOWNLOAD_FOLDER}' folder..."
)

downloaded_count = 0
TEST_LIMIT = 20  # Set a safety limit for testing. Increase or remove to download all.

for laptop in laptop_products_list:
    if downloaded_count >= TEST_LIMIT:
        print(f"\n[+] Reached the test limit of {TEST_LIMIT} downloads.")
        break

    original_path = laptop["path"]
    file_name = original_path.split("/")[-1]
    save_path = os.path.join(DOWNLOAD_FOLDER_PATH, file_name)

    # --- ANTI-BAN RULE: SKIP EXISTING FILES ---
    # Avoids making redundant server requests if you restart the script
    if os.path.exists(save_path):
        print(f" -> [SKIP] {file_name} already exists on your Mac.")
        continue

    # Clean the path string to prevent URL formatting issues (removes duplicate 'export/')
    clean_path = original_path.lstrip("/").replace("export/", "", 1)
    url_primary = f"https://data.icecat.biz/export/{clean_path}"

    try:
        # Request the regional XML file using HTTP Basic Authentication
        response = requests.get(
            url_primary, auth=HTTPBasicAuth(USERNAME, PASSWORD), timeout=10
        )

        if response.status_code == 200:
            with open(save_path, "wb") as f_out:
                f_out.write(response.content)
            print(
                f" -> [OK] Downloaded: {file_name} ({laptop['brand']} - {laptop['mpn']})"
            )
            downloaded_count += 1

            # --- ANTI-BAN RULE: RATE LIMITING ---
            # Pauses the script for 0.5 seconds to be polite to Icecat servers
            time.sleep(0.5)

        elif response.status_code == 404:
            # Fallback strategy: If regional file is missing, try the global INT repository
            url_fallback = (
                f"https://data.icecat.biz/export/freexml/INT/{file_name}"
            )
            fallback_response = requests.get(
                url_fallback,
                auth=HTTPBasicAuth(USERNAME, PASSWORD),
                timeout=10,
            )

            if fallback_response.status_code == 200:
                with open(save_path, "wb") as f_out:
                    f_out.write(fallback_response.content)
                print(f" -> [OK - INT Fallback] Downloaded: {file_name}")
                downloaded_count += 1
                time.sleep(0.5)
            else:
                # If it doesn't exist anywhere, move on silently
                continue
        else:
            print(
                f" [-] Server returned status code {response.status_code} for {file_name}"
            )

    except Exception as e:
        print(f" [-] Connection error for file {file_name}: {e}")
        time.sleep(2)  # Pause longer if there's a network error

print(
    f"\n[+] Operation completed! Synchronized {downloaded_count} XML files to your Mac."
)