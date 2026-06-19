"""
reference_loaders.py
--------------------
Loads every JSON reference file from the ``reference/`` directory.
All symbols are module-level constants so they are read once at import time.
"""

import os
import json

_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# ---------------------------------------------------------------------------
# Low-level loaders
# ---------------------------------------------------------------------------

def _load_reference_list(filename: str, default_val=None):
    path = os.path.join(_BASE_DIR, "reference", filename)
    if os.path.exists(path):
        try:
            with open(path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as exc:
            print(f"WARNING: Failed to load {filename}: {exc}")
    return default_val if default_val is not None else []


def _load_reference_dict(filename: str) -> dict:
    return _load_reference_list(filename, default_val={})


def _load_multilingual_map() -> dict:
    return _load_reference_dict("multilingual_keywords.json")


def _load_intent_keywords() -> dict:
    """Load per-category keyword files from reference/keywords/."""
    keywords_dir = os.path.join(_BASE_DIR, "reference", "keywords")
    keywords: dict = {}
    if os.path.exists(keywords_dir):
        for filename in os.listdir(keywords_dir):
            if filename.endswith(".json"):
                category = filename[:-5]
                try:
                    with open(os.path.join(keywords_dir, filename), 'r', encoding='utf-8') as f:
                        keywords[category] = json.load(f)
                except Exception:
                    pass
    return keywords


# ---------------------------------------------------------------------------
# Module-level constants (loaded once)
# ---------------------------------------------------------------------------

MULTILINGUAL_MAP: dict = _load_multilingual_map()

BRANDS: list = _load_reference_list(
    "brands.json",
    default_val=["apple", "lenovo", "dell", "hp", "asus", "acer",
                 "msi", "razer", "sager", "lg", "microsoft", "gigabyte", "samsung"],
)
BRAND_MISSPELLINGS: dict = _load_reference_dict("brand_misspellings.json")

# Build NEGATIONS with guaranteed core patterns
NEGATIONS: list = _load_reference_list("negations.json", default_val=[])
_ESSENTIAL_NEGATIONS = [
    r'\bno\b', r'\bnon\b', r'\bniente\b', r'\bsenza\b', r'\bwithout\b',
    r'\bzero\b', r'\bvietat', r'\besclus', r'\banti', r'\bexclude\b',
    r'\bavoid\b', r'\bskip\b', r'\bnever\b', r'\bdon\'t\b', r'\bdo not\b',
    r'\bnothing\b', r'\bnessun\b', r'\bnessuno\b', r'\brefus',
]
for _neg in _ESSENTIAL_NEGATIONS:
    if _neg not in NEGATIONS:
        NEGATIONS.append(_neg)

CONJUNCTIONS: list = _load_reference_list("conjunctions.json")
PREFERENCES: list = _load_reference_list("preferences.json")

OS_PATTERNS: dict = _load_reference_dict("os_patterns.json") or {
    "windows": {"keywords": ["windows", "win"], "db_filter": "windows"},
    "mac":     {"keywords": ["mac", "macos", "osx", "macbook"], "db_filter": "mac"},
    "chrome":  {"keywords": ["chrome", "chromebook", "chromeos"], "db_filter": "chrome"},
}

SPEC_PATTERNS: dict   = _load_reference_dict("spec_patterns.json")
CPU_FAMILY_PATTERNS: list = _load_reference_list("cpu_family_patterns.json")
FORM_FACTORS: dict    = _load_reference_dict("form_factors.json")
GPU_NEGATIONS: dict   = _load_reference_dict("gpu_negations.json")
BUDGET_PATTERNS: dict = _load_reference_dict("budget_patterns.json")
SCORING_HEURISTICS: dict = _load_reference_dict("scoring_heuristics.json")

INTENT_KEYWORDS: dict = _load_intent_keywords()
