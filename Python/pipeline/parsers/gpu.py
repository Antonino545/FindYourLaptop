"""
pipeline/parsers/gpu.py
------------------------
Extract and normalize GPU model from raw fields and titles.
"""

import re
import pandas as pd

def extract_gpu_from_title(title, current_gpu_model):
    if not isinstance(title, str):
        title = str(title)
    
    gpu_patterns = [
        r"(GTX|RTX|MX)\s*\d{2,4}(\s*Ti|\s*Super|\s*Mobile)?[A-Z]?(\s*\((\d+)\s*GB\))?",
        r"(GT)\s*\d{3,4}(\s*Ti|\s*Super|\s*Mobile)?[A-Z]?(\s*\((\d+)\s*GB\))?",
        r"(Quadro\s*[A-Z]*\d{3,4})",
        r"(Radeon\s*(RX|Pro|Vega)\s*\d{3,4}(\s*M|Mobile|XT)?)",
    ]

    full_pattern = "|".join(gpu_patterns)
    match = re.search(full_pattern, title, flags=re.IGNORECASE)

    if match:
        gpu_model = match.group(0).strip().upper()
        gpu_model = re.sub(r'[()]', '', gpu_model)
        gpu_model = re.sub(r'\s+', '-', gpu_model)
        gpu_model = re.sub(r'(GTX|RTX)(?!-)', r'\1-', gpu_model)
        gpu_model = re.sub(r'TI(?!-)|-TI', '-TI', gpu_model)
        gpu_model = gpu_model.lower()
        if gpu_model.__contains__("rtx") or gpu_model.__contains__("gtx") or gpu_model.__contains__(
                "mx") or gpu_model.__contains__("gt") or gpu_model.__contains__("quadro") or gpu_model.__contains__(
            "geforce"):
            return "NVIDIA-" + gpu_model
        return gpu_model

    return current_gpu_model


def parse_gpu(raw_gpu, title: str = "") -> tuple[str, bool]:
    """
    Extract the GPU model slug and return (gpu_slug, dedicated_gpu_bool).
    """
    extracted = extract_gpu_from_title(title, raw_gpu)
    
    if pd.isnull(extracted) or str(extracted).lower() in ('nan', 'none', ''):
        gpu_val = 'integrated'
    else:
        gpu_val = str(extracted).lower().strip()

    # Pre-clean formatting: replace spaces with dashes, convert to lowercase
    gpu_val = gpu_val.replace(' ', '-')
    gpu_val = re.sub(r'-+', '-', gpu_val).strip('-')

    # Define lists of patterns/keywords that signify integrated or CPU leakage
    cpu_keywords = [
        r'celeron', r'pentium', r'atom', r'ryzen', r'core', r'i3', r'i5', r'i7', r'i9', r'n4000', r'n4020',
        r'n4120', r'n5095', r'n5030', r'j3455', r'j4105', r'8250u', r'8265u', r'1135g7', r'1195g7', r'6300u',
        r'8350u', r'8365u', r'8650u', r'8665', r'6600u', r'6820', r'7500', r'7600u', r'8565u', r'7200',
        r'7300u', r'exynos', r'z8350', r'm3-8100y', r'dual-core', r'1005g1'
    ]
    
    integrated_keywords = [
        r'integrated', r'integreted', r'intergrated', r'ntegrated', r'graphics', r'graphic',
        r'gma', r'hd', r'uhd', r'iris', r'xe', r'qm77', r'shared', r'uma', r'built-in', r'embedded',
        r'apple', r'm1', r'm2', r'm3', r'arm', r'mali', r'mediatek', r'powervr', r'lollipop',
        r'chrome', r'default_no_selection_value', r'unknown', r'no', r'other', r'posterior-de-2.0-mp',
        r'ddr5', r'gddr5', r'hp-15', r'hp-pavilion', r'inspiron', r'lcd', r'led-ips', r'ips',
        r'windows', r'google', r'^gt\d{2}\b'
    ]

    # Check if GPU is just "intel" or is general Intel integrated graphics
    # If the gpu_val contains "intel" and does not contain "arc" (Intel Arc is dedicated)
    if 'intel' in gpu_val and 'arc' not in gpu_val:
        gpu_val = 'integrated'

    # If the gpu_val is exactly "intel" (failsafe)
    if gpu_val == 'intel':
        gpu_val = 'integrated'

    # Check CPU leaks
    for kw in cpu_keywords:
        if re.search(kw, gpu_val, re.IGNORECASE):
            gpu_val = 'integrated'
            break

    # Check other integrated/non-GPU terms
    for kw in integrated_keywords:
        if re.search(kw, gpu_val, re.IGNORECASE):
            gpu_val = 'integrated'
            break

    # Standardize dedicated GPU cleanups
    gpu_val = gpu_val.replace('geforce-', '')
    gpu_val = gpu_val.replace('nvidia-', '')
    
    # Clean up prefix/suffix and normalize GPU names
    while True:
        prev = gpu_val
        gpu_val = re.sub(r'^(?:nvidia|geforce|dedicated|the-latest|graphics|laptops|‎)[-\s]?', '', gpu_val, flags=re.IGNORECASE)
        if gpu_val == prev:
            break

    # Normalize ti suffix spacing (e.g. 3050ti -> 3050-ti)
    gpu_val = re.sub(r'(\d+)(ti)\b', r'\1-\2', gpu_val, flags=re.IGNORECASE)

    while True:
        prev = gpu_val
        gpu_val = re.sub(r'(?:-graphics|-laptop-gpu|-laptop|-gpu|-with-.*|-max-q.*)$', '', gpu_val, flags=re.IGNORECASE)
        if gpu_val == prev:
            break

    # If there are commas or messy text like boost/power
    if ',' in gpu_val or 'boost' in gpu_val or 'clock' in gpu_val or 'power' in gpu_val or len(gpu_val) > 40:
        m = re.search(r'(rtx|gtx|mx|radeon|rx|vega|arc|celeron|uhd|iris)[-\s]?\d{3,4}(?:[-\s]?ti)?', gpu_val, re.IGNORECASE)
        if m:
            gpu_val = m.group(0).lower().replace(' ', '-')
            
    # Final dash clean up
    gpu_val = re.sub(r'-+', '-', gpu_val).strip('-')
    
    if gpu_val in ('nan', 'none', '', 'intel'):
        gpu_val = 'integrated'
        
    dedicated_gpu = gpu_val != 'integrated'
    
    return gpu_val, dedicated_gpu


def format_gpu_for_display(gpu_slug: str, vram: str | None = None) -> str:
    """
    Convert a stored GPU slug back to a human-readable display name.
    """
    if not gpu_slug or gpu_slug == "integrated":
        return "Integrated Graphics"

    name = gpu_slug.replace("-", " ").upper()
    # Re-add known brand prefixes
    if name.startswith("RTX") or name.startswith("GTX") or name.startswith("MX") or name.startswith("QUADRO") or name.startswith("GT "):
        name = "NVIDIA " + name
    elif name.startswith("RADEON") or name.startswith("RX"):
        name = "AMD " + name
    elif name.startswith("ARC"):
        name = "Intel " + name

    if vram:
        name = f"{name} {vram}"

    return name.strip()
