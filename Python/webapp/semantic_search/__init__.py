"""
semantic_search/__init__.py
---------------------------
Entry-point for the semantic search pipeline.

Public API
~~~~~~~~~~
- perform_semantic_search(query, client_filters, tags, df,
                          embedding_model, laptop_embeddings,
                          lang='en') -> pd.DataFrame

Pipeline stages
~~~~~~~~~~~~~~~
1. Pre-filter by explicit client UI filters (budget, OS, RAM, …)
2. Compute cosine-similarity scores against laptop embeddings
3. Apply text-level hard filters extracted from the free-text query
4. Apply COCOS rigid prototype filters per detected intent/tag
5. Apply hybrid heuristic scoring bonuses & penalties
6. Apply final brand inclusion / exclusion guardrails
7. Sort, threshold, and attach MatchReasons / Tradeoffs
"""

import os
import re

import numpy as np
import pandas as pd

from .utils import get_cached_query_embedding, safe_bool, normalize_ui_tag
from .reference_loaders import (
    BRANDS, BRAND_MISSPELLINGS, OS_PATTERNS, SCORING_HEURISTICS,
)
from .intent_detection import (
    detect_search_intents, apply_ui_tag_intents,
    translate_and_expand_multilingual, is_negated, is_preferred,
)
from .filters import (
    extract_and_apply_text_filters,
    apply_cocos_rigid_filters_safe,
    apply_data_quality_penalties,
)
from .scoring import apply_hybrid_scoring_heuristics
from .tcl_ranking import TCL_WEIGHT, concept_for, tcl_scores
from .explanations import build_match_explanations

_BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Re-export the cache toggle so callers that import it from the old location
# still work without changes.
USE_HF_INFERENCE_API = False


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def perform_semantic_search(
    query: str,
    client_filters: dict,
    tags: list,
    df: pd.DataFrame,
    embedding_model,
    laptop_embeddings: np.ndarray,
    lang: str = "en",
) -> pd.DataFrame:
    """
    Run the full semantic search pipeline and return a ranked DataFrame.

    Parameters
    ----------
    query             : Raw user query string.
    client_filters    : Dict of explicit UI filters (budget, os, ram, …).
    tags              : List of selected UI tag strings.
    df                : Full laptop catalogue DataFrame.
    embedding_model   : Sentence-Transformers model with `.encode()`.
    laptop_embeddings : Pre-computed NumPy embedding matrix (N × D).
    lang              : ISO 639-1 language code for result explanations
                        ('en', 'it', 'es', 'fr', 'de').  Default: 'en'.

    Returns
    -------
    Ranked pd.DataFrame with 'Score', 'MatchReasons', and 'Tradeoffs' columns.
    """
    if df is None or df.empty:
        return pd.DataFrame()

    catalogue = df
    df = df.copy()
    query_lower = query.lower()

    # =========================================================================
    # 1. PRE-FILTERING – explicit client UI filters
    # =========================================================================

    # Track original row positions so the embedding matrix can be sliced to
    # match any filtered subset of the DataFrame.
    df['__orig_position'] = np.arange(len(df))

    # Drop rows with no price (unlisted / invalid listings)
    price_col = pd.to_numeric(df.get('Price', 0), errors='coerce').fillna(0)
    df = df[price_col >= 1.0]

    if client_filters:
        budget = client_filters.get('budget')
        if budget:
            min_price = float(budget.get('min', 0))
            max_price = float(budget.get('max', 100_000))
            df = df[(df['Price'] >= min_price) & (df['Price'] <= max_price)]

        os_val = client_filters.get('os')
        if os_val:
            df = df[df['OS'].astype(str).str.contains(os_val, case=False, na=False)]

        ram_val = client_filters.get('ram')
        if ram_val:
            try:
                df = df[df['RAM'].astype(float) == float(ram_val)]
            except Exception:
                pass

        storage_val = client_filters.get('storage')
        if storage_val:
            df = df[df['Storage'].astype(str).str.contains(storage_val, case=False, na=False)]

        cpu_val = client_filters.get('processor')
        if cpu_val:
            cpu_str = str(cpu_val).lower().strip()
            if cpu_str.startswith('ryzen'):
                cpu_str = cpu_str.replace('ryzen', 'r')
            df = df[df['CPU'].astype(str).str.contains(cpu_str, case=False, na=False)]

        gpu_val = client_filters.get('graphics')
        if gpu_val:
            gpu_val_lower = str(gpu_val).lower().strip()
            gpu_filters = SCORING_HEURISTICS.get("gpu_filters", {})
            if gpu_val_lower in gpu_filters:
                df = df[df['GPU'].astype(str).str.contains(
                    gpu_filters[gpu_val_lower], case=False, na=False, regex=True
                )]
            else:
                df = df[df['GPU'].astype(str).str.contains(gpu_val, case=False, na=False)]

        store_val = client_filters.get('store')
        if store_val:
            df = df[df['Store'].astype(str).str.contains(store_val, case=False, na=False)]

    if df.empty:
        return pd.DataFrame()

    # Synchronise the embedding matrix to the filtered DataFrame
    remaining_positions  = df['__orig_position'].values
    laptop_embeddings    = laptop_embeddings[remaining_positions]
    df.drop(columns=['__orig_position'], inplace=True)

    # =========================================================================
    # 2. SEMANTIC SCORING via cosine similarity
    # =========================================================================

    # Detect intents early to expand query and standardize semantic vectors
    ui_tags = [normalize_ui_tag(t) for t in tags if isinstance(t, str)]
    intents = apply_ui_tag_intents(detect_search_intents(query_lower), ui_tags)

    canonical_intent_tags = []
    for intent_name, active in intents.items():
        if active and intent_name not in ['everyday']:
            if intent_name == 'portability':
                canonical_intent_tags.extend(['travel', 'portable', 'lightweight'])
            elif intent_name == 'creative':
                canonical_intent_tags.extend(['creative', 'design', 'editing'])
            elif intent_name == 'workstation':
                canonical_intent_tags.extend(['workstation', 'cad', 'developer'])
            elif intent_name == 'touchscreen':
                canonical_intent_tags.extend(['touchscreen', '2-in-1', 'stylus'])
            else:
                canonical_intent_tags.append(intent_name)

    # Expand the query with multilingual synonyms, UI-tag terms, and canonical intent tags
    local_tags   = translate_and_expand_multilingual(query_lower)
    ui_tag_terms = []
    for tag in ui_tags:
        ui_tag_terms.extend(tag.replace('&', ' ').split())

    expanded_terms = set(local_tags + ui_tag_terms + canonical_intent_tags)
    if expanded_terms:
        expanded_query = f"{query} {' '.join(sorted(expanded_terms))}"
    else:
        expanded_query = query

    query_embedding = get_cached_query_embedding(expanded_query, embedding_model)

    dot_product       = np.dot(laptop_embeddings, query_embedding)
    embeddings_norm   = np.linalg.norm(laptop_embeddings, axis=1)
    query_norm        = np.linalg.norm(query_embedding)
    similarities      = dot_product / (embeddings_norm * query_norm + 1e-8)

    df = df.copy()
    clipped    = np.clip(similarities, 0.10, 0.65)
    normalized = (clipped - 0.10) / 0.55
    df['Score'] = (30.0 + normalized * 60.0).round(2)

    # Drop any zero-price rows that may have slipped through
    price_col = pd.to_numeric(df.get('Price', 0), errors='coerce').fillna(0)
    df = df[price_col >= 1.0]

    # =========================================================================
    # 3. TEXT FILTERS (brand, OS, RAM, storage, screen, CPU, form-factor …)
    # =========================================================================

    extracted_df = extract_and_apply_text_filters(query_lower, df)
    if not extracted_df.empty:
        df = extracted_df

    # ── OS negation guardrails (second pass after text-filter) ───────────────
    for os_name, config in OS_PATTERNS.items():
        pattern = r'\b(' + '|'.join(re.escape(k) for k in config["keywords"]) + r')\b'
        if re.search(pattern, query_lower):
            if any(is_negated(k, query_lower) for k in config["keywords"]):
                df = df[~df['OS'].astype(str).str.lower().str.contains(config["db_filter"], na=False)]

    # ── Brand negation guardrails ────────────────────────────────────────────
    query_for_brands = query_lower
    for typo, correct in BRAND_MISSPELLINGS.items():
        query_for_brands = re.sub(rf'\b{typo}\b', correct, query_for_brands)

    for b in BRANDS:
        if re.search(rf'\b{b}s?\b', query_for_brands) and (is_negated(b, query_for_brands) or is_negated(f"{b}s", query_for_brands)):
            df = df[~df['Brand'].astype(str).str.lower().str.contains(b, na=False)]

    if re.search(r'\b(macbooks?|macs?)\b', query_for_brands):
        if (
            is_negated('macbook', query_for_brands)
            or is_negated('macbooks', query_for_brands)
            or is_negated('mac', query_for_brands)
            or is_negated('macs', query_for_brands)
        ):
            df = df[~df['Brand'].astype(str).str.lower().str.contains('apple', na=False)]

    # =========================================================================
    # 4. INTENT DETECTION + COCOS RIGID FILTERS
    # =========================================================================
    sh = SCORING_HEURISTICS

    # ── TAG → COCOS dispatch ─────────────────────────────────────────────────
    # UI Tag              Intent key      COCOS name
    # ─────────────────── ─────────────── ──────────
    # Gaming              gaming          Gaming
    # Dev & CAD           workstation     Workstation / Creative
    # Design & Editing    creative        Creative
    # Office & Business   office          Office
    # Travel & Battery    portability     Travel
    # Study               study           Education
    # Media               media           Everyday
    # Professional        professional    Professional
    # Everyday            everyday        Everyday
    # Battery             battery         Travel
    # Budget Friendly     budget          Everyday
    # High Performance    power           Workstation

    if intents['gaming']:
        df = apply_cocos_rigid_filters_safe(df, 'Gaming', _BASE_DIR)

    if intents['workstation']:
        cw = sh.get("creative_workstation", {})
        ws_keywords = cw.get("explicit_workstation_keywords", [
            'workstation', 'work-station', 'calcolo pesante', 'cad', '3d',
            'rendering', 'compilazione', 'compile', 'blender', 'autocad',
            'solidworks', 'maya', 'houdini',
        ])
        explicit_workstation = any(k in query_lower for k in ws_keywords)
        cocos_name = 'Workstation' if explicit_workstation else 'Creative'
        df = apply_cocos_rigid_filters_safe(df, cocos_name, _BASE_DIR)

    if intents['creative']:
        df = apply_cocos_rigid_filters_safe(df, 'Creative', _BASE_DIR)

    if intents['study']:
        df = apply_cocos_rigid_filters_safe(df, 'Education', _BASE_DIR)

    if intents['portability']:
        df = apply_cocos_rigid_filters_safe(df, 'Travel', _BASE_DIR)
        port        = sh.get("portability", {})
        screen_lim  = port.get("travel_screen_limit", 14.5)
        weight_lim  = port.get("travel_weight_limit", 1.5)
        weight_temp = pd.to_numeric(df.get('ItemWeightKg', 2.0), errors='coerce').fillna(2.0)
        screen_temp = pd.to_numeric(df.get('ScreenSize',   0.0), errors='coerce').fillna(0.0)

        strict = df[(screen_temp <= screen_lim) & (weight_temp <= weight_lim)]
        if not strict.empty:
            df = strict
        else:
            relaxed_weight = port.get("travel_weight_limit_relaxed", 1.8)
            relaxed = df[weight_temp <= relaxed_weight]
            if not relaxed.empty:
                df = relaxed

    if intents['office']:
        df = apply_cocos_rigid_filters_safe(df, 'Office', _BASE_DIR)

    if intents['media']:
        df = apply_cocos_rigid_filters_safe(df, 'Everyday', _BASE_DIR)

    if intents['professional']:
        df = apply_cocos_rigid_filters_safe(df, 'Professional', _BASE_DIR)

    if intents['everyday']:
        df = apply_cocos_rigid_filters_safe(df, 'Everyday', _BASE_DIR)

    if intents['battery'] and not intents['portability']:
        df = apply_cocos_rigid_filters_safe(df, 'Travel', _BASE_DIR)

    if intents['budget'] and not any([
        intents['gaming'], intents['workstation'],
        intents['creative'], intents['professional'],
    ]):
        df = apply_cocos_rigid_filters_safe(df, 'Everyday', _BASE_DIR)

    if intents['power'] and not any([
        intents['gaming'], intents['workstation'],
        intents['creative'], intents['professional'],
    ]):
        df = apply_cocos_rigid_filters_safe(df, 'Workstation', _BASE_DIR)

    if intents['touchscreen'] and 'Touchscreen' in df.columns:
        ts_filtered = df[safe_bool(df['Touchscreen'])]
        if not ts_filtered.empty:
            df = ts_filtered

    # =========================================================================
    # 5. HYBRID HEURISTIC SCORING
    # =========================================================================

    cpu_str     = df['CPU'].astype(str).str.lower()     if 'CPU'          in df.columns else pd.Series("", index=df.index)
    gpu_str     = df['GPU'].astype(str).str.lower()     if 'GPU'          in df.columns else pd.Series("", index=df.index)
    os_str      = df['OS'].astype(str).str.lower()      if 'OS'           in df.columns else pd.Series("", index=df.index)
    model_str   = df['Model'].astype(str).str.lower()   if 'Model'        in df.columns else pd.Series("", index=df.index)
    storage_str = df['Storage'].astype(str).str.lower() if 'Storage'      in df.columns else pd.Series("", index=df.index)

    current_year  = pd.Timestamp.now().year
    ram_numeric   = pd.to_numeric(df.get('RAM',          8.0), errors='coerce').fillna(8.0)
    weight_numeric = pd.to_numeric(df.get('ItemWeightKg', 2.0), errors='coerce').fillna(2.0)
    price_numeric  = pd.to_numeric(df.get('Price',      1000.0), errors='coerce').fillna(1000.0)
    year_numeric   = pd.to_numeric(df.get('Year',   current_year), errors='coerce').fillna(current_year)
    dedicated_gpu  = safe_bool(df.get('DedicatedGPU', pd.Series(['False'] * len(df), index=df.index)))

    is_chromebook = (
        os_str.str.contains('chrome', na=False)
        | model_str.str.contains('chromebook', na=False)
    )

    df = apply_data_quality_penalties(
        df, cpu_str, ram_numeric, storage_str, year_numeric, current_year, is_chromebook
    )
    df = apply_hybrid_scoring_heuristics(
        df, query_lower, cpu_str, gpu_str, ram_numeric, weight_numeric,
        price_numeric, dedicated_gpu, is_chromebook, intents,
    )

    df['Score'] = df['Score'].clip(0.0, 100.0).round(2)

    # =========================================================================
    # 6. FINAL BRAND GUARDRAILS
    # =========================================================================

    # Hard brand inclusion (explicit, non-negated, non-preferred)
    req_brands = []
    for b in BRANDS:
        if (
            re.search(rf'\b{b}s?\b', query_for_brands)
            and not (is_negated(b, query_for_brands) or is_negated(f"{b}s", query_for_brands))
            and not (is_preferred(b, query_for_brands) or is_preferred(f"{b}s", query_for_brands))
        ):
            req_brands.append(b)

    has_mac = re.search(r'\bmacbooks?\b', query_for_brands) or re.search(r'\bmacs?\b', query_for_brands)
    if (
        has_mac
        and not (
            (re.search(r'\bmacbook\b', query_for_brands) and is_negated('macbook', query_for_brands))
            or (re.search(r'\bmacbooks\b', query_for_brands) and is_negated('macbooks', query_for_brands))
            or (re.search(r'\bmac\b', query_for_brands) and is_negated('mac', query_for_brands))
            or (re.search(r'\bmacs\b', query_for_brands) and is_negated('macs', query_for_brands))
        )
        and not (
            (re.search(r'\bmacbook\b', query_for_brands) and is_preferred('macbook', query_for_brands))
            or (re.search(r'\bmacbooks\b', query_for_brands) and is_preferred('macbooks', query_for_brands))
            or (re.search(r'\bmac\b', query_for_brands) and is_preferred('mac', query_for_brands))
            or (re.search(r'\bmacs\b', query_for_brands) and is_preferred('macs', query_for_brands))
        )
        and 'apple' not in req_brands
    ):
        req_brands.append('apple')

    if req_brands:
        brand_regex  = '|'.join(req_brands)
        brand_matches = df['Brand'].astype(str).str.lower().str.contains(brand_regex, na=False)
        df.loc[~brand_matches, 'Score'] = 0.0

    # Hard Apple/Chromebook exclusions
    if any(is_negated(w, query_for_brands) for w in ['apple', 'macbook', 'macbooks', 'mac', 'macs', 'macos']):
        df = df[~df['Brand'].astype(str).str.lower().str.contains('apple', na=False)]
        if 'OS' in df.columns:
            df = df[~df['OS'].astype(str).str.lower().str.contains('mac', na=False)]

    if any(is_negated(w, query_for_brands) for w in ['chrome', 'chromebook', 'chromebooks', 'chromeos', 'chrome-os', 'google']):
        if 'OS'    in df.columns:
            df = df[~df['OS'].astype(str).str.lower().str.contains('chrome', na=False)]
        if 'Model' in df.columns:
            df = df[~df['Model'].astype(str).str.lower().str.contains('chromebook', na=False)]

    # =========================================================================
    # 7. THRESHOLD, SORT, AND BUILD EXPLANATIONS
    # =========================================================================

    if df.empty:
        df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'],
                inplace=True, errors='ignore')
        return df

    # The cutoff looks at the text score. Non-English queries score lower overall,
    # so laptops that T^CL puts in the requested concept get in with less.
    concept  = concept_for(intents, query_lower)
    tcl      = tcl_scores(concept, catalogue).reindex(df.index) if concept else None
    relevant = df['Score'] >= 50.0
    if tcl is not None:
        relevant |= tcl.notna() & (df['Score'] >= 35.0)
    df = df[relevant] if relevant.any() else df[df['Score'] >= 35.0]

    if tcl is not None and tcl.notna().any():
        df = df.copy()
        df['Score'] = (
            (1 - TCL_WEIGHT) * df['Score'] + TCL_WEIGHT * tcl.reindex(df.index).fillna(0.0)
        ).round(2)

    df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'],
            inplace=True, errors='ignore')

    df['Price_is_zero'] = (df['Price'] == 0.0).astype(int)
    df.sort_values(
        by=['Score', 'Price_is_zero', 'Price', 'Year'],
        ascending=[False, True, True, False],
        inplace=True,
    )
    df.drop(columns=['Price_is_zero'], inplace=True, errors='ignore')

    # Attach multilingual explanations
    explanations = df.apply(
        lambda row: build_match_explanations(row, intents, query_lower, lang=lang),
        axis=1,
    )
    df = pd.concat([df, explanations], axis=1)

    return df.copy()
