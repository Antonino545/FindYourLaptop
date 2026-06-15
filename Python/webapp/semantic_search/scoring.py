"""
scoring.py
----------
Hybrid heuristic scoring logic applied on top of the cosine-similarity
base scores produced by the embedding model.

Public API
~~~~~~~~~~
- apply_hybrid_scoring_heuristics(df, query_lower, cpu_str, gpu_str,
      ram_numeric, weight_numeric, price_numeric, dedicated_gpu,
      is_chromebook, intents) -> pd.DataFrame
"""

import re
import pandas as pd

from .reference_loaders import SCORING_HEURISTICS
from .intent_detection import extract_preferred_brands

# ---------------------------------------------------------------------------
# Main scoring function
# ---------------------------------------------------------------------------

def apply_hybrid_scoring_heuristics(
    df: pd.DataFrame,
    query_lower: str,
    cpu_str: pd.Series,
    gpu_str: pd.Series,
    ram_numeric: pd.Series,
    weight_numeric: pd.Series,
    price_numeric: pd.Series,
    dedicated_gpu: pd.Series,
    is_chromebook: pd.Series,
    intents: dict,
) -> pd.DataFrame:
    """
    Apply intent-aware score adjustments (bonuses and penalties) in-place on
    *df['Score']* and return the modified DataFrame.

    Each intent block is self-contained so the logic is easy to follow and
    extend.
    """
    sh = SCORING_HEURISTICS  # alias for brevity

    # ── Gaming ───────────────────────────────────────────────────────────────
    if intents['gaming']:
        no_ded_gpu = ~dedicated_gpu
        df.loc[no_ded_gpu, 'Score'] *= 0.5
        df.loc[cpu_str.str.contains(
            r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12', na=False
        ), 'Score'] *= 0.4
        is_low_gpu = (
            gpu_str.str.contains(r'intel|uhd|iris|integrated|amd graphics|radeon graphics', na=False)
            & ~gpu_str.str.contains(r'780m|680m', na=False)
        )
        df.loc[is_low_gpu & no_ded_gpu, 'Score'] *= 0.5

    # ── Creative / Workstation ───────────────────────────────────────────────
    if intents['creative'] or intents['workstation']:
        df.loc[cpu_str.str.contains(r'celeron|pentium|atom|a4|a6|a8', na=False), 'Score'] *= 0.5
        df.loc[ram_numeric < 16.0, 'Score'] *= 0.4

        is_apple       = df['Brand'].astype(str).str.lower().str.contains('apple', na=False)
        heavy_creative = [
            r'\bvideo\b', r'\brender', r'\b3d\b', r'\bpro\b',
            r'\bpesant', r'\bheavy\b', r'\bpesado\b', r'\blourd\b',
        ]
        if any(re.search(w, query_lower) for w in heavy_creative):
            df.loc[is_apple & (ram_numeric < 16.0), 'Score']  = 0.0
            df.loc[ram_numeric < 16.0, 'Score']               *= 0.2

        df.loc[dedicated_gpu, 'Score']          += 10.0
        df.loc[ram_numeric >= 16.0, 'Score']    += 8.0
        df.loc[ram_numeric >= 32.0, 'Score']    += 5.0
        df.loc[cpu_str.str.contains(r'i7|i9|r7|r9|m[1234]\s*(?:pro|max)|ultra', na=False), 'Score'] += 5.0

    # ── Portability / Travel ─────────────────────────────────────────────────
    if intents['portability']:
        df.loc[(weight_numeric > 0.1) & (weight_numeric <= 1.5), 'Score'] *= 1.15

        commute_words = [
            r'\bcommut', r'\bpendolar', r'\btrain\b', r'\btreno\b', r'\btren\b',
            r'\bzug\b', r'\bzaino\b', r'\bmochila\b', r'\bbackpack\b',
            r'\bviagg', r'\bviaj', r'\baereo\b', r'\bflight\b',
        ]
        if any(re.search(w, query_lower) for w in commute_words):
            df.loc[weight_numeric > 1.45, 'Score']                            = 0.0
            df.loc[cpu_str.str.contains(r'h\b|hx\b|i9|ryzen\s*9', na=False), 'Score'] *= 0.2
        else:
            df.loc[weight_numeric > 1.6, 'Score'] = 0.0

    # ── Media / Entertainment ────────────────────────────────────────────────
    if intents['media']:
        df.loc[is_chromebook, 'Score']                                        += 15.0
        df.loc[(price_numeric > 100) & (price_numeric <= 600) & ~is_chromebook, 'Score'] += 5.0
        df.loc[(weight_numeric > 2.4) & ~is_chromebook, 'Score']             *= 0.90

    # ── Budget ───────────────────────────────────────────────────────────────
    if intents['budget']:
        df.loc[(price_numeric > 0) & (price_numeric <= 550) & (ram_numeric >= 8.0), 'Score'] += 12.0
        df.loc[(price_numeric > 1200) & (price_numeric > 0), 'Score']        *= 0.5
        df.loc[price_numeric == 0, 'Score']                                   *= 0.8

    # ── Battery ──────────────────────────────────────────────────────────────
    if intents['battery']:
        df.loc[cpu_str.str.contains(r'm1|m2|m3|m4|snapdragon|arm', na=False), 'Score'] += 15.0
        df.loc[cpu_str.str.contains(r'u\b', na=False) & ~cpu_str.str.contains(r'h\b', na=False), 'Score'] += 10.0
        df.loc[cpu_str.str.contains(r'h\b|hx\b', na=False), 'Score']         *= 0.85

    # ── High Performance / Power ─────────────────────────────────────────────
    if intents['power']:
        df.loc[cpu_str.str.contains(
            r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12|mediatek|intel-core-2-duo', na=False
        ), 'Score'] *= 0.3

        is_integrated_gpu = (
            gpu_str.str.contains(r'intel|uhd|iris|integrated|amd graphics|radeon graphics', na=False)
            & ~gpu_str.str.contains(r'780m|680m|arc', na=False)
        )
        df.loc[is_integrated_gpu & ~dedicated_gpu, 'Score']    *= 0.5
        df.loc[ram_numeric <= 4.0, 'Score']                    *= 0.4
        df.loc[(ram_numeric < 8.0) & (ram_numeric > 4.0), 'Score'] *= 0.6

        df.loc[dedicated_gpu, 'Score']                         += 8.0
        df.loc[ram_numeric >= 16.0, 'Score']                   += 10.0
        df.loc[ram_numeric >= 32.0, 'Score']                   += 5.0
        df.loc[cpu_str.str.contains(r'h\b|hx\b|hs\b|m[1234]\s*(?:pro|max)', na=False), 'Score'] += 10.0

    # ── Study ────────────────────────────────────────────────────────────────
    if intents['study']:
        if intents['gaming']:
            # Study + Gaming: portable gaming laptops win
            high_ram     = ram_numeric >= 16.0
            modern_cpu   = cpu_str.str.contains(
                r'i[3579]-1[234]\d{3}|ultra|ryzen\s*[3579]\s*[789]\d{3}|r[3579]-[789]\d{3}', na=False
            )
            very_portable = dedicated_gpu & (weight_numeric > 0.5) & (weight_numeric <= 2.2)
            portable      = dedicated_gpu & (weight_numeric > 0.5) & (weight_numeric <= 2.5)
            heavy         = dedicated_gpu & (weight_numeric > 2.5)

            df.loc[very_portable, 'Score']                              += 20.0
            df.loc[portable & ~very_portable, 'Score']                  += 15.0
            df.loc[heavy, 'Score']                                      += 10.0
            df.loc[dedicated_gpu & modern_cpu & high_ram, 'Score']      += 5.0
            df.loc[~dedicated_gpu, 'Score']                             *= 0.6
        else:
            good_specs = ram_numeric >= 8.0
            df.loc[(weight_numeric > 0.5) & (weight_numeric <= 1.8) & good_specs, 'Score'] += 5.0
            df.loc[ram_numeric >= 16.0, 'Score']                         += 5.0
            df.loc[(price_numeric > 100) & (price_numeric <= 800) & good_specs, 'Score']   += 5.0

    # ── Touchscreen ──────────────────────────────────────────────────────────
    if intents['touchscreen'] and 'Touchscreen' in df.columns:
        from .utils import safe_bool as _safe_bool
        ts_col    = _safe_bool(df['Touchscreen'])
        is2in1_col = _safe_bool(df.get('Is2in1', pd.Series(False, index=df.index)))
        df.loc[ts_col | is2in1_col, 'Score'] += 20.0
        df.loc[~(ts_col | is2in1_col), 'Score'] = 0.0  # zero-tolerance for non-touch

    # ── Generation penalties ─────────────────────────────────────────────────
    df.loc[cpu_str.str.contains(r'i[3579]-[2345]\d{3}|i[3579]-\d{3}\b', na=False), 'Score'] *= 0.80
    df.loc[cpu_str.str.contains(r'i[3579]-[67]\d{3}', na=False), 'Score']                   *= 0.85
    df.loc[cpu_str.str.contains(r'i[3579]-[89]\d{3}', na=False), 'Score']                   *= 0.90
    df.loc[cpu_str.str.contains(
        r'ryzen-[3579]-[123]\d{3}|r[3579]-[123]\d{3}|ryzen\s*[3579]\s*[123]\d{3}', na=False
    ), 'Score'] *= 0.90

    df.loc[gpu_str.str.contains(r'gtx-9|gtx-8|gtx-7|gtx-6|geforce-9|geforce-8|geforce-7', na=False), 'Score'] *= 0.80
    df.loc[gpu_str.str.contains(r'gtx-10', na=False), 'Score']   *= 0.85
    df.loc[gpu_str.str.contains(r'gtx-16', na=False), 'Score']   *= 0.90
    df.loc[gpu_str.str.contains(r'rtx-20', na=False), 'Score']   *= 0.95

    # ── Modern hardware boosts ────────────────────────────────────────────────
    df.loc[cpu_str.str.contains(r'i[3579]-1[234]\d{3}|ultra', na=False), 'Score']          += 5.0
    df.loc[cpu_str.str.contains(r'ryzen\s*[3579]\s*[789]\d{3}|r[3579]-[789]\d{3}', na=False), 'Score'] += 5.0
    df.loc[
        cpu_str.str.contains(r'm2|m3|m4', na=False)
        & df['Brand'].astype(str).str.contains('Apple', case=False, na=False),
        'Score',
    ] += 5.0
    df.loc[gpu_str.str.contains(r'rtx-40|rtx 40', na=False), 'Score'] += 8.0

    # ── Preferred-brand bonus ────────────────────────────────────────────────
    preferred_brands = extract_preferred_brands(query_lower)
    if preferred_brands:
        brand_col = df['Brand'].astype(str).str.lower()
        for b in preferred_brands:
            df.loc[brand_col.str.contains(b, na=False), 'Score'] += 15.0

    return df
