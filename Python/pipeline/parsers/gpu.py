"""
pipeline/parsers/gpu.py
------------------------
Extract and normalize GPU model from raw fields and titles.
Properly distinguishes between Dedicated and Integrated GPUs while
preserving the specific model name for integrated graphics (e.g., Vega 8).
"""

import re
import pandas as pd

# Patterns that indicate a true Dedicated GPU
# (Acronyms are strictly clean here because we pre-normalize the string)
DEDICATED_PATTERNS = [
    # Nvidia RTX, GTX, MX series
    r"\b((?:RTX|GTX|MX)\s*-?\s*[A-Z]?\d{2,4}\s*(?:Ti|Super|Mobile|Ada)?)\b",
    # Older Nvidia GT series
    r"\b(GT\s*-?\s*\d{3,4}\s*(?:Ti|Super|Mobile)?)\b",
    # Nvidia Quadro
    r"\b(Quadro\s*(?:RTX)?\s*[A-Z]?\d{3,4})\b",
    # AMD Radeon RX & Pro Dedicated Mobile
    r"\b((?:AMD\s*)?Radeon\s*(?:RX|Pro)\s*\d{3,4}\s*(?:M|S|XT)?)\b",
    # Intel Arc Dedicated
    r"\b((?:Intel\s*)?Arc\s*[A-Z]\d{3}\s*M?)\b"
]

# Patterns that indicate an Integrated GPU.
INTEGRATED_PATTERNS = [
    # AMD Vega Series
    r"\b((?:AMD\s*)?Radeon\s*(?:RX\s*)?Vega\s*\d+)\b",
    # AMD R-Series
    r"\b((?:AMD\s*)?Radeon\s*R[34579])\b",
    # AMD Modern Integrated
    r"\b((?:AMD\s*)?Radeon\s*\d{3}M)\b",
    # AMD Generic
    r"\b(AMD\s*Radeon\s*Graphics)\b",
    r"\b(AMD\s*Radeon)\b",
    r"\b(Radeon\s*Graphics)\b",
    # Intel Integrated
    r"\b((?:Intel\s*)?Iris\s*Xe(?:\s*Graphics)?)\b",
    r"\b((?:Intel\s*)?UHD\s*(?:Graphics)?(?:\s*\d{3,4})?)\b",
    r"\b((?:Intel\s*)?HD\s*(?:Graphics)?(?:\s*\d{3,4})?)\b",
    r"\b(Intel\s*Graphics)\b",
    # Apple
    r"\b(Apple\s*M[1-9]\s*(?:Pro|Max|Ultra)?\s*(?:GPU|Graphics)?)\b"
]


def _clean_slug(text: str) -> str:
    """Standardizes spacing and casing for the database slug."""
    s = text.upper().strip()

    # Replace any spaces with dashes
    s = re.sub(r'\s+', '-', s)

    # Ensure families have a dash (GTX1650 -> GTX-1650)
    s = re.sub(r'(GTX|RTX|MX|GT|RX)(?!-)', r'\1-', s)

    # Fix Ti suffix spacing (GTX-1650TI -> GTX-1650-TI)
    s = re.sub(r'TI(?!-)|-TI$', '-TI', s)

    # Clean up any accidental double dashes
    s = re.sub(r'-+', '-', s)
    # fix gt-x-1650 -> GTX-1650
    s = re.sub(r'GT[-\s]*X', 'GTX', s)
    s = re.sub(r'RT[-\s]*X', 'GTX', s)


    return s.lower()


def parse_gpu(raw_gpu, title: str = "") -> tuple[str, bool]:
    """
    Extract the GPU model slug and return (gpu_slug, dedicated_gpu_bool).
    """
    if pd.isna(raw_gpu): raw_gpu = ""
    if pd.isna(title): title = ""

    search_text = f"{str(raw_gpu)} {str(title)}"

    # 1. PRE-NORMALIZE FRACTURED ACRONYMS
    # Aggressively stitch together messy typos before applying patterns.
    # This turns "gt-x-1650" or "g t x" instantly into "GTX"
    search_text = re.sub(r'(?i)r[-\s_]*t[-\s_]*x', 'RTX', search_text)
    search_text = re.sub(r'(?i)g[-\s_]*t[-\s_]*x', 'GTX', search_text)
    search_text = re.sub(r'(?i)\bm[-\s_]*x\b', 'MX', search_text)
    search_text = re.sub(r'(?i)\br[-\s_]*x\b', 'RX', search_text)
    search_text = re.sub(r'(?i)\bg[-\s_]*t\b', 'GT', search_text)

    # 2. Replace remaining dashes/underscores with spaces for smooth regex matching
    search_text = search_text.replace('-', ' ').replace('_', ' ')

    # 3. Search for a Dedicated GPU
    for pat in DEDICATED_PATTERNS:
        match = re.search(pat, search_text, re.IGNORECASE)
        if match:
            return _clean_slug(match.group(1)), True

    # 4. Search for known Integrated GPUs to preserve their name
    for pat in INTEGRATED_PATTERNS:
        match = re.search(pat, search_text, re.IGNORECASE)
        if match:
            return _clean_slug(match.group(1)), False

    # 5. Catch exact standalone strings
    raw_clean = str(raw_gpu).strip().lower()
    if raw_clean in ('amd', 'intel', 'integrated'):
        return raw_clean, False

    # 6. Fallback if nothing is found
    return "integrated", False


def format_gpu_for_display(gpu_slug: str, vram: str | None = None) -> str:
    """
    Convert a stored GPU slug back to a human-readable display name.
    """
    if not gpu_slug or gpu_slug == "integrated":
        return "Integrated Graphics"

    # Start by replacing dashes and capitalizing words
    name = gpu_slug.replace("-", " ").title()

    # Fix specific casing that .title() messes up
    replacements = {
        "Amd": "AMD",
        "Rtx": "RTX",
        "Gtx": "GTX",
        "Mx": "MX",
        "Rx": "RX",
        "Gt ": "GT ",
        "Uhd": "UHD",
        "Hd ": "HD ",
        "Ti": "Ti"
    }
    for old, new in replacements.items():
        name = name.replace(old, new)

    # Re-add brands if they are missing
    if name.startswith("RTX") or name.startswith("GTX") or name.startswith("MX") or name.startswith(
            "Quadro") or name.startswith("GT "):
        name = "NVIDIA " + name
    elif name.startswith("RX ") or name.startswith("Radeon"):
        if not name.startswith("AMD"):
            name = "AMD " + name

    if vram:
        name = f"{name} {vram}"

    return name.strip()