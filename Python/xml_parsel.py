import xml.etree.ElementTree as ET
import pandas as pd
import re


# =========================
# 1. LOAD XML
# =========================
tree = ET.parse("xml_file.xml")
root = tree.getroot()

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
df_final.to_csv("output.csv", index=False)