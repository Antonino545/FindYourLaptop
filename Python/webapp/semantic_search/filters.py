"""
filters.py
----------
Hard filtering logic:
  - extract_and_apply_text_filters  – brand / OS / RAM / storage / screen / CPU / form-factor
  - apply_cocos_rigid_filters       – prototype-driven column filters
  - apply_cocos_rigid_filters_safe  – non-emptying wrapper
  - apply_data_quality_penalties    – score penalties for stale/incomplete data
"""

import os
import re
import json

import numpy as np
import pandas as pd

from .reference_loaders import (
    BRANDS, BRAND_MISSPELLINGS, OS_PATTERNS,
    CPU_FAMILY_PATTERNS, FORM_FACTORS, SCORING_HEURISTICS,
)
from .intent_detection import is_negated, is_preferred
from .utils import safe_bool

_BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------------------
# Text / explicit query filters
# ---------------------------------------------------------------------------

def extract_and_apply_text_filters(query_lower: str, df: pd.DataFrame) -> pd.DataFrame:
    """
    Apply all explicit text-based filters extracted from the query:
    brand inclusion/exclusion, OS, RAM, storage, screen size, CPU family,
    form factors, dedicated GPU exclusion, and budget ceiling.
    """
    filtered_df = df.copy()

    # ── Brand normalisation ──────────────────────────────────────────────────
    query_for_brands = query_lower
    for typo, correct in BRAND_MISSPELLINGS.items():
        query_for_brands = re.sub(rf'\b{typo}\b', correct, query_for_brands)

    positive_brands, negative_brands = [], []

    for b in BRANDS:
        if re.search(rf'\b{b}\b', query_for_brands):
            if is_negated(b, query_for_brands):
                negative_brands.append(b)
            elif is_preferred(b, query_for_brands):
                pass  # soft preference – handled by scoring, not hard filter
            else:
                positive_brands.append(b)

    if re.search(r'\b(macbook|mac)\b', query_for_brands):
        if is_negated('macbook', query_for_brands) or is_negated('mac', query_for_brands):
            if 'apple' not in negative_brands:
                negative_brands.append('apple')
        elif is_preferred('macbook', query_for_brands) or is_preferred('mac', query_for_brands):
            pass
        else:
            if 'apple' not in positive_brands and 'apple' not in negative_brands:
                positive_brands.append('apple')

    if positive_brands:
        brand_regex = '|'.join(positive_brands)
        filtered_df = filtered_df[
            filtered_df['Brand'].astype(str).str.lower().str.contains(brand_regex, na=False)
        ]
    for b in negative_brands:
        filtered_df = filtered_df[
            ~filtered_df['Brand'].astype(str).str.lower().str.contains(b, na=False)
        ]

    # ── OS filter ────────────────────────────────────────────────────────────
    for os_name, config in OS_PATTERNS.items():
        keywords   = config["keywords"]
        db_filter  = config["db_filter"]
        pattern    = r'\b(' + '|'.join(re.escape(k) for k in keywords) + r')\b'
        if re.search(pattern, query_lower):
            negated = any(is_negated(k, query_lower) for k in keywords)
            os_col  = filtered_df['OS'].astype(str).str.lower()
            if negated:
                filtered_df = filtered_df[~os_col.str.contains(db_filter, na=False)]
            else:
                filtered_df = filtered_df[os_col.str.contains(db_filter, na=False)]

    # ── RAM filter ───────────────────────────────────────────────────────────
    ram_match = re.search(
        r'\b(\d+)\s*(?:gb\s*ram|go\s*ram|ram|giga|go)\b'
        r'|\b(?:ram|mémoire|memoria|arbeitsspeicher)\s*(\d+)\s*(?:gb|go)\b',
        query_lower,
    )
    if ram_match:
        val = int(ram_match.group(1) or ram_match.group(2))
        filtered_df = filtered_df[pd.to_numeric(filtered_df.get('RAM', 0), errors='coerce') == val]
    else:
        for g in re.findall(r'\b(\d+)\s*(?:gb|go)\b', query_lower):
            if int(g) in [4, 8, 12, 16, 24, 32, 64]:
                filtered_df = filtered_df[
                    pd.to_numeric(filtered_df.get('RAM', 0), errors='coerce') == int(g)
                ]
                break

    # ── Storage filter ───────────────────────────────────────────────────────
    tb_match = re.search(r'\b(\d+)\s*(?:tb|to|tera)\b', query_lower)
    if tb_match:
        val = int(tb_match.group(1))
        filtered_df = filtered_df[
            filtered_df.get('Storage', pd.Series(dtype=str))
                .astype(str).str.lower()
                .str.contains(rf'\b{val}\s*(?:tb|to)\b|\b{val}(?:tb|to)\b', na=False)
        ]
    else:
        for g in re.findall(r'\b(\d+)\s*(?:gb|go)\b', query_lower):
            if int(g) in [128, 256, 512, 1024, 2048]:
                filtered_df = filtered_df[
                    filtered_df.get('Storage', pd.Series(dtype=str))
                        .astype(str).str.lower()
                        .str.contains(rf'\b{g}\s*(?:gb|go|ssd|hdd)', na=False)
                ]
                break

    # ── Screen size filter ───────────────────────────────────────────────────
    screen_match = re.search(
        r'\b(\d+(?:\.\d+)?)\s*(?:inch|pollici|pouces|pulgadas|zoll|")', query_lower
    )
    if screen_match:
        val = float(screen_match.group(1))
        screen_numeric = pd.to_numeric(filtered_df.get('ScreenSize', 0), errors='coerce')
        filtered_df = filtered_df[(screen_numeric >= val - 0.5) & (screen_numeric <= val + 0.5)]

    # ── CPU family filter ────────────────────────────────────────────────────
    for cpu_cfg in CPU_FAMILY_PATTERNS:
        if re.search(cpu_cfg["query_pattern"], query_lower):
            negated = any(is_negated(t, query_lower) for t in cpu_cfg["negation_triggers"])
            cpu_col = filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower()
            if negated:
                filtered_df = filtered_df[~cpu_col.str.contains(cpu_cfg["db_pattern"], na=False)]
            else:
                filtered_df = filtered_df[cpu_col.str.contains(cpu_cfg["db_pattern"], na=False)]
            break

    # ── Form-factor filters ──────────────────────────────────────────────────
    for col, pattern in FORM_FACTORS.items():
        if re.search(pattern, query_lower) and col in filtered_df.columns:
            filtered_df = filtered_df[safe_bool(filtered_df[col])]

    # ── Dedicated GPU exclusion ──────────────────────────────────────────────
    if re.search(
        r'\b(dedicated\s*gpu|scheda\s*video\s*dedicata|gpu\s*dedicata|'
        r'dedicated\s*graphics|tarjeta\s*gráfica\s*dedicada|'
        r'carte\s*graphique\s*dédiée|dedizierte\s*grafikkarte)\b',
        query_lower,
    ):
        if any(is_negated(t, query_lower) for t in
               ["gpu", "scheda", "tarjeta", "carte", "grafikkarte"]):
            filtered_df = filtered_df[
                ~safe_bool(filtered_df.get('DedicatedGPU',
                           pd.Series(False, index=filtered_df.index)))
            ]

    # ── Budget ceiling ───────────────────────────────────────────────────────
    budget_match = re.search(
        r'(?:^|[\s·,;])(?:less than|less|lower than|lower|smaller than|smaller|under|max|massimo|'
        r'sotto i|sotto|budget di|budget von|budget de|budget|menos de|menos|menor de|menor|'
        r'inferior a|inferior|máximo|presupuesto de|presupuesto|moins de|moins|inférieur à|inférieur|'
        r'maximum|sous|unter|weniger als|weniger|kleiner als|kleiner|maximal|price|prezzo|precio|'
        r'prix|preis|around|about|approx|approximately|circa|all\'incirca|intorno a|intorno|environ|'
        r'autour de|autour|alrededor de|alrededor|cerca de|cerca|aproximadamente|ungefähr|etwa|'
        r'rund|ca|minore di|minore|inferiore a|inferiore|≤|<=|<)'
        r'\s*(?:<=|<=|≤|<|=)?\s*(?:€|\$)?\s*(\d+)\b\s*(?:€|\$|euro|euros|dollars)?',
        query_lower,
    )
    if budget_match:
        max_price = float(budget_match.group(1))
        price_col = pd.to_numeric(filtered_df.get('Price', 0), errors='coerce').fillna(0)
        filtered_df = filtered_df[(price_col > 0) & (price_col <= max_price)]

    return filtered_df


# ---------------------------------------------------------------------------
# COCOS prototype rigid filters
# ---------------------------------------------------------------------------

def apply_cocos_rigid_filters(df: pd.DataFrame, category_name: str, base_dir: str) -> pd.DataFrame:
    """
    Load the prototype JSON for *category_name* and hard-filter *df* so that
    only rows satisfying all mandatory attributes survive.
    Returns the original *df* unchanged on any error.
    """
    filename = category_name.capitalize() if category_name.lower() != 'everyday' else 'Everyday'
    prototype_path = os.path.join(base_dir, f'../../data/prototypes/{filename}.json')
    if not os.path.exists(prototype_path):
        return df

    try:
        with open(prototype_path, 'r', encoding='utf-8') as f:
            raw_data = json.load(f)

        category_key  = list(raw_data.keys())[0]
        concept_data  = raw_data[category_key]
        filtered_df   = df.copy()

        for col_name, attributes in concept_data.items():
            if col_name not in filtered_df.columns:
                continue

            for attr, val in attributes.items():
                if float(val) < 1.0:
                    continue

                is_negative = attr.startswith('-')
                clean_attr  = attr.lstrip('-').strip()

                if col_name in ['RAM', 'ScreenSize']:
                    try:
                        attr_val = float(clean_attr)
                        col_vals = pd.to_numeric(filtered_df[col_name], errors='coerce')
                        if is_negative:
                            filtered_df = filtered_df[col_vals != attr_val]
                        else:
                            filtered_df = filtered_df[col_vals == attr_val]
                    except (ValueError, TypeError):
                        pass

                elif col_name == 'DedicatedGPU':
                    is_true  = clean_attr.lower() == 'true'
                    col_vals = safe_bool(filtered_df[col_name])
                    if is_negative:
                        filtered_df = filtered_df[col_vals != is_true]
                    else:
                        filtered_df = filtered_df[col_vals == is_true]

                else:
                    col_str = filtered_df[col_name].astype(str)
                    if is_negative:
                        filtered_df = filtered_df[
                            ~col_str.str.contains(clean_attr, case=False, na=False, regex=False)
                        ]
                    else:
                        filtered_df = filtered_df[
                            col_str.str.contains(clean_attr, case=False, na=False, regex=False)
                        ]

        return filtered_df

    except Exception:
        return df


def apply_cocos_rigid_filters_safe(df: pd.DataFrame, category_name: str, base_dir: str) -> pd.DataFrame:
    """
    Wrapper around apply_cocos_rigid_filters that reverts to *df* if the
    filtered result would be empty (fail-open behaviour).
    """
    result = apply_cocos_rigid_filters(df, category_name, base_dir)
    return df if result.empty else result


# ---------------------------------------------------------------------------
# Data quality penalties
# ---------------------------------------------------------------------------

def apply_data_quality_penalties(
    df: pd.DataFrame,
    cpu_str: pd.Series,
    ram_numeric: pd.Series,
    storage_str: pd.Series,
    year_numeric: pd.Series,
    current_year: int,
    is_chromebook: pd.Series,
) -> pd.DataFrame:
    """
    Downgrade scores for listings with missing spec fields, tiny storage,
    insufficient RAM, or outdated hardware generations.
    """
    # ── Missing-spec penalty ─────────────────────────────────────────────────
    unknown_count = pd.Series(0, index=df.index)
    for col in ['CPU', 'GPU', 'RAM', 'Storage']:
        if col in df.columns:
            col_str  = df[col].astype(str).str.lower()
            is_unk   = col_str.isin(['unknown', 'nan', 'n/a', 'none', '']) | df[col].isna()
            unknown_count += is_unk.astype(int)
    df['Score'] *= (0.85 ** unknown_count)

    # ── Tiny-storage penalty ─────────────────────────────────────────────────
    is_tiny_storage = storage_str.str.contains(
        r'\b(?:16|32|64)\s*gb\b|\b(?:16|32|64)gb\b', na=False
    )
    df.loc[is_tiny_storage & ~is_chromebook, 'Score'] *= 0.75
    df.loc[is_tiny_storage &  is_chromebook, 'Score'] *= 0.90

    # ── Low-RAM penalty ──────────────────────────────────────────────────────
    is_low_ram = ram_numeric <= 4.0
    df.loc[is_low_ram & ~is_chromebook, 'Score'] *= 0.70
    df.loc[is_low_ram &  is_chromebook, 'Score'] *= 0.90

    # ── Age penalty (>2 years old loses up to 25 %) ──────────────────────────
    device_age       = current_year - year_numeric
    age_penalty_pct  = np.clip((device_age - 2) * 0.05, 0.0, 0.25)
    df['Score']     *= (1.0 - age_penalty_pct)

    return df
