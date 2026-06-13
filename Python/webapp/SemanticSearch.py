import os
import json
import numpy as np
import pandas as pd
import re

# Set this to True to enable query translation/expansion via Hugging Face Serverless API.
# Set to False to run completely locally (CPU-only, no API calls, no rate limits).
USE_HF_INFERENCE_API = False

# Simple cache to hold query embeddings (keys: expanded_query, values: numpy array embedding)
# Saves duplicate embedding generations, making clicked suggestions load instantly (0ms latency).
_QUERY_EMBEDDING_CACHE = {}
_MAX_CACHE_SIZE = 128


def get_cached_query_embedding(query, embedding_model):
    if query in _QUERY_EMBEDDING_CACHE:
        return _QUERY_EMBEDDING_CACHE[query]

    # Maintain cache size
    if len(_QUERY_EMBEDDING_CACHE) >= _MAX_CACHE_SIZE:
        # Evict oldest entry (FIFO)
        oldest_key = next(iter(_QUERY_EMBEDDING_CACHE))
        _QUERY_EMBEDDING_CACHE.pop(oldest_key)

    embedding = embedding_model.encode(query, convert_to_numpy=True)
    _QUERY_EMBEDDING_CACHE[query] = embedding
    return embedding


def _load_multilingual_map():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(base_dir, "reference", "multilingual_keywords.json")
    if os.path.exists(json_path):
        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"DEBUG: Failed to load multilingual_keywords.json: {e}")

    return {}


MULTILINGUAL_MAP = _load_multilingual_map()


# ==========================================
# Global Reference Loaders
# ==========================================
def _load_reference_list(filename, default_val=None):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(base_dir, "reference", filename)
    if os.path.exists(json_path):
        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"DEBUG: Failed to load {filename}: {e}")
    return default_val if default_val is not None else []


def _load_reference_dict(filename):
    return _load_reference_list(filename, default_val={})


BRANDS = _load_reference_list("brands.json")
BRAND_MISSPELLINGS = _load_reference_dict("brand_misspellings.json")
NEGATIONS = _load_reference_list("negations.json")
CONJUNCTIONS = _load_reference_list("conjunctions.json")
PREFERENCES = _load_reference_list("preferences.json")

OS_PATTERNS = _load_reference_dict("os_patterns.json")
SPEC_PATTERNS = _load_reference_dict("spec_patterns.json")
CPU_FAMILY_PATTERNS = _load_reference_list("cpu_family_patterns.json")
FORM_FACTORS = _load_reference_dict("form_factors.json")
GPU_NEGATIONS = _load_reference_dict("gpu_negations.json")
BUDGET_PATTERNS = _load_reference_dict("budget_patterns.json")
SCORING_HEURISTICS = _load_reference_dict("scoring_heuristics.json")


# ==========================================
# Global Search Intent Keywords
# ==========================================
def _load_intent_keywords():
    """
    Dynamically loads all search intent keyword lists from JSON files inside
    the reference/keywords directory.
    """
    base_dir = os.path.dirname(os.path.abspath(__file__))
    keywords_dir = os.path.join(base_dir, "reference", "keywords")
    keywords = {}
    if os.path.exists(keywords_dir):
        for filename in os.listdir(keywords_dir):
            if filename.endswith(".json"):
                category = filename[:-5]  # Remove '.json'
                try:
                    with open(os.path.join(keywords_dir, filename), 'r', encoding='utf-8') as f:
                        keywords[category] = json.load(f)
                except Exception as e:
                    print(f"DEBUG: Failed to load {filename}: {e}")
    return keywords


INTENT_KEYWORDS = _load_intent_keywords()

# ==========================================
# AI/CS study composite intent keywords
# (multilingual: EN, IT, ES, FR, DE)
# ==========================================
_AI_STUDY_PATTERNS = [
    r'machine\s*learning', r'deep\s*learning', r'neural\s*network',
    r'ai\s*train', r'train.*model', r'artificial\s*intel',
    r'data\s*science', r'computer\s*science', r'computer\s*sicence',  # typo-tolerant
    r'informatica', r'intelligenza\s*artificiale', r'inteligenza\s*artiiciale',  # IT + typos
    r'inteligencia\s*artificial',  # ES
    r'intelligence\s*artificielle', r'apprentissage\s*automatique',  # FR
    r'künstliche\s*intelligenz', r'maschinelles\s*lernen',  # DE
    r'pytorch', r'tensorflow', r'keras', r'cuda', r'gpu\s*train',
]

# ==========================================
# Touchscreen / convertible intent patterns
# (multilingual: EN, IT, ES, FR, DE)
# ==========================================
_TOUCHSCREEN_PATTERNS = [
    r'\btouch\s*screen\b', r'\btouchscreen\b', r'\btouch\b',
    r'\bstylus\b', r'\bstilo\b', r'\bpenna\b',
    r'\b2[\s\-]?in[\s\-]?1\b', r'\btwo[\s\-]?in[\s\-]?one\b',
    r'\bconvertible\b', r'\bconvertibile\b',
    r'\btavoletta\s*grafica\b', r'\btavoletta\b',
    r'\bipad\s*like\b', r'\bcome\s*un\s*ipad\b',
    r'\bflip\b', r'\b360\b',
    r'\btáctil\b', r'\bpantalla\s*tactil\b',
    r'\btactile\b', r'\bécran\s*tactile\b',
    r'\bberührungsbildschirm\b', r'\bzeichnen\b',
    r'\bdisegnare\b', r'\bdibujar\b', r'\bdessiner\b',
    r'\bdigital\s*art\b', r'\barte\s*digitale\b',
    r'\billustraz', r'\billustrat',
]


# ==========================================
# Refactored Helper Functions
# ==========================================

def detect_search_intents(query_lower):
    """
    Detects user search intents based on predefined keyword mappings loaded from JSON files.
    Returns a dictionary of boolean intent flags.

    FIX v2:
    - Added 'touchscreen' intent flag (multilingual patterns).
    - Added composite AI/CS study intent: when study + AI keywords co-occur,
      also activates 'power' and 'workstation' so GPU/RAM boosts fire.
    """
    intents = {
        'gaming': any(k in query_lower for k in INTENT_KEYWORDS.get('gaming', [])),
        'workstation': any(
            k in query_lower for k in INTENT_KEYWORDS.get('workstation', [])) or 'workstation' in query_lower,
        'creative': any(k in query_lower for k in INTENT_KEYWORDS.get('creative', [])),
        'study': any(k in query_lower for k in INTENT_KEYWORDS.get('study', [])),
        'portability': any(k in query_lower for k in INTENT_KEYWORDS.get('portability', [])),
        'media': any(k in query_lower for k in INTENT_KEYWORDS.get('media', [])),
        'budget': any(k in query_lower for k in INTENT_KEYWORDS.get('budget', [])),
        'office': any(k in query_lower for k in INTENT_KEYWORDS.get('office', [])),
        'professional': any(k in query_lower for k in INTENT_KEYWORDS.get('professional', [])),
        'everyday': any(k in query_lower for k in INTENT_KEYWORDS.get('everyday', [])),
        'battery': any(k in query_lower for k in INTENT_KEYWORDS.get('battery', [])),
        'power': any(k in query_lower for k in INTENT_KEYWORDS.get('power', [])),
        'touchscreen': False,  # populated below
    }

    # --- Touchscreen / convertible intent (multilingual) ---
    intents['touchscreen'] = any(re.search(p, query_lower) for p in _TOUCHSCREEN_PATTERNS)

    # --- Composite AI/CS study intent ---
    # When a study query also implies AI/ML training, escalate to power+workstation
    # so that dedicated GPU and high RAM requirements are enforced.
    is_ai_study = intents['study'] and any(re.search(p, query_lower) for p in _AI_STUDY_PATTERNS)
    # Also catch direct AI queries that don't have explicit "student" wording
    is_direct_ai = any(re.search(p, query_lower) for p in _AI_STUDY_PATTERNS)
    if is_ai_study or (is_direct_ai and not intents['gaming']):
        intents['power'] = True
        # Only escalate to workstation if not already gaming (gaming handles GPU differently)
        if not intents['gaming']:
            intents['workstation'] = True

    # Resolve precedence rules (Creative is suppressed if Workstation is active)
    if intents['workstation']:
        intents['creative'] = False

    return intents


def apply_data_quality_penalties(df, cpu_str, ram_numeric, storage_str, year_numeric, current_year, is_chromebook):
    """
    Applies data quality and specification penalties to the Score column.
    """
    dq = SCORING_HEURISTICS.get("data_quality", {})
    important_specs = dq.get("important_specs", ['CPU', 'GPU', 'RAM', 'Storage'])
    unknown_values = dq.get("unknown_values", ['unknown', 'nan', 'n/a', 'none', ''])
    tiny_storage_regex = dq.get("tiny_storage_regex", r'\b(?:16|32|64)\s*gb\b|\b(?:16|32|64)gb\b')
    low_ram_limit = dq.get("low_ram_limit", 4.0)
    age_penalty_base_years = dq.get("age_penalty_base_years", 2)
    age_penalty_multiplier = dq.get("age_penalty_multiplier", 0.05)
    age_penalty_cap = dq.get("age_penalty_cap", 0.25)

    # A. Penalize 15% for EVERY missing important specification
    unknown_count = pd.Series(0, index=df.index)
    for col in important_specs:
        if col in df.columns:
            col_str = df[col].astype(str).str.lower()
            is_unknown = col_str.isin(unknown_values) | df[col].isna()
            unknown_count += is_unknown.astype(int)

    df['Score'] *= (0.85 ** unknown_count)

    # B. Percentage Malus for extremely small storage (16GB, 32GB, 64GB)
    is_tiny_storage = storage_str.str.contains(tiny_storage_regex, na=False)
    df.loc[is_tiny_storage & ~is_chromebook, 'Score'] *= 0.75  # -25% penalty
    df.loc[is_tiny_storage & is_chromebook, 'Score'] *= 0.90  # -10% penalty

    # C. Percentage Malus for extremely low RAM (<= 4GB)
    is_low_ram = ram_numeric <= low_ram_limit
    df.loc[is_low_ram & ~is_chromebook, 'Score'] *= 0.70  # -30% penalty
    df.loc[is_low_ram & is_chromebook, 'Score'] *= 0.90  # -10% penalty

    # D. Progressive Percentage Malus for Device Age
    device_age = current_year - year_numeric
    # 0% penalty for laptops <= base years old. multiplier per year after. Capped at cap.
    age_penalty_pct = np.clip((device_age - age_penalty_base_years) * age_penalty_multiplier, 0.0, age_penalty_cap)
    df['Score'] *= (1.0 - age_penalty_pct)

    return df


def apply_hybrid_scoring_heuristics(
        df, query_lower, cpu_str, gpu_str, ram_numeric, weight_numeric, price_numeric, dedicated_gpu,
        is_chromebook, intents
):
    """
    Applies hybrid intent-based scoring adjustments, generational hardware penalties, and modern boosts.
    """
    sh = SCORING_HEURISTICS

    # --- Gaming Intent ---
    if intents['gaming']:
        g = sh.get("gaming", {})
        no_ded_gpu = ~dedicated_gpu
        df.loc[no_ded_gpu, 'Score'] *= 0.5

        low_cpu_pattern = g.get("low_end_cpu_regex", r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12')
        df.loc[cpu_str.str.contains(low_cpu_pattern, na=False), 'Score'] *= 0.4

        low_gpu_pattern = g.get("low_end_gpu_regex", r'intel|uhd|iris|integrated|amd graphics|radeon graphics')
        low_gpu_except = g.get("low_end_gpu_exception_regex", r'780m|680m')

        is_low_gpu = gpu_str.str.contains(low_gpu_pattern, na=False) & (
            ~gpu_str.str.contains(low_gpu_except, na=False))
        df.loc[is_low_gpu & no_ded_gpu, 'Score'] *= 0.5

    # --- Creative & Workstation Intent ---
    if intents['creative'] or intents['workstation']:
        cw = sh.get("creative_workstation", {})
        low_cpu_pattern = cw.get("low_end_cpu_regex", r'celeron|pentium|atom|a4|a6|a8')
        df.loc[cpu_str.str.contains(low_cpu_pattern, na=False), 'Score'] *= 0.5
        df.loc[ram_numeric < 8.0, 'Score'] *= 0.7
        # Boost good hardware for creative/workstation intent
        df.loc[dedicated_gpu, 'Score'] += 10.0
        df.loc[(ram_numeric >= 16.0), 'Score'] += 8.0
        df.loc[(ram_numeric >= 32.0), 'Score'] += 5.0

        boost_cpu_pattern = cw.get("boost_cpu_regex", r'i7|i9|r7|r9|m[1234]\s*(?:pro|max)|ultra')
        df.loc[cpu_str.str.contains(boost_cpu_pattern, na=False), 'Score'] += 5.0

    # --- Portability Intent ---
    if intents['portability']:
        port = sh.get("portability", {})
        boost_lim = port.get("weight_boost_limit", 1.5)
        boost_coeff = port.get("weight_boost_coeff", 1.15)
        penalty_lim = port.get("weight_penalty_limit", 2.3)
        penalty_coeff = port.get("weight_penalty_coeff", 0.75)

        df.loc[(weight_numeric > 0.1) & (weight_numeric <= boost_lim), 'Score'] *= boost_coeff
        df.loc[weight_numeric > penalty_lim, 'Score'] *= penalty_coeff

    # --- Media Intent ---
    if intents['media']:
        med = sh.get("media", {})
        chromebook_b = med.get("chromebook_boost", 15.0)
        non_chromebook_b = med.get("non_chromebook_boost", 5.0)
        penalty_lim = med.get("weight_penalty_limit", 2.4)
        penalty_coeff = med.get("weight_penalty_coeff", 0.90)

        df.loc[is_chromebook, 'Score'] += chromebook_b
        df.loc[(price_numeric > 100) & (price_numeric <= 600) & ~is_chromebook, 'Score'] += non_chromebook_b
        df.loc[(weight_numeric > penalty_lim) & ~is_chromebook, 'Score'] *= penalty_coeff

    # --- Budget Intent ---
    if intents['budget']:
        bud = sh.get("budget", {})
        max_price_lim = bud.get("max_price_limit", 550)
        min_ram_lim = bud.get("min_ram_limit", 8.0)
        boost_val = bud.get("boost_value", 12.0)
        high_price_lim = bud.get("high_price_limit", 1200)
        high_price_p = bud.get("high_price_penalty", 0.5)
        unknown_price_p = bud.get("unknown_price_penalty", 0.8)

        df.loc[
            (price_numeric > 0) & (price_numeric <= max_price_lim) & (ram_numeric >= min_ram_lim), 'Score'] += boost_val
        df.loc[(price_numeric > high_price_lim) & (price_numeric > 0), 'Score'] *= high_price_p
        df.loc[price_numeric == 0, 'Score'] *= unknown_price_p  # Penalize laptops with unknown price

    # --- Battery Intent ---
    if intents['battery']:
        bat = sh.get("battery", {})
        eff_regex = bat.get("efficient_cpu_boost_regex", r'm1|m2|m3|m4|snapdragon|arm')
        eff_boost = bat.get("efficient_cpu_boost_value", 15.0)
        u_regex = bat.get("u_cpu_boost_regex", r'u\b')
        u_exclude = bat.get("u_cpu_boost_exclude_regex", r'h\b')
        u_boost = bat.get("u_cpu_boost_value", 10.0)
        hungry_regex = bat.get("power_hungry_cpu_regex", r'h\b|hx\b')
        hungry_penalty = bat.get("power_hungry_cpu_penalty", 0.85)

        # Boost highly efficient CPUs
        df.loc[cpu_str.str.contains(eff_regex, na=False), 'Score'] += eff_boost
        df.loc[cpu_str.str.contains(u_regex, na=False) & ~cpu_str.str.contains(u_exclude, na=False), 'Score'] += u_boost
        df.loc[cpu_str.str.contains(hungry_regex, na=False), 'Score'] *= hungry_penalty  # Penalize power hungry CPUs

    # --- Power / Performance Intent ---
    if intents['power']:
        pw = sh.get("power", {})
        low_cpu_regex = pw.get("low_end_cpu_regex",
                               r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12|mediatek|intel-core-2-duo')
        low_cpu_penalty = pw.get("low_end_cpu_penalty", 0.3)
        low_gpu_regex = pw.get("low_end_gpu_regex", r'intel|uhd|iris|integrated|amd graphics|radeon graphics')
        low_gpu_except = pw.get("low_end_gpu_exception_regex", r'780m|680m|arc')
        low_gpu_penalty = pw.get("low_end_gpu_penalty", 0.5)
        very_low_ram_lim = pw.get("very_low_ram_limit", 4.0)
        very_low_ram_p = pw.get("very_low_ram_penalty", 0.4)
        low_ram_lim = pw.get("low_ram_limit", 8.0)
        low_ram_p = pw.get("low_ram_penalty", 0.6)
        dedicated_gpu_boost = pw.get("dedicated_gpu_boost", 8.0)
        ram_boost_16 = pw.get("ram_boost_16", 10.0)
        ram_boost_32 = pw.get("ram_boost_32", 5.0)
        high_cpu_regex = pw.get("high_end_cpu_regex", r'h\b|hx\b|hs\b|m[1234]\s*(?:pro|max)')
        high_cpu_boost = pw.get("high_end_cpu_boost", 10.0)

        # Crush low-end CPUs
        df.loc[cpu_str.str.contains(low_cpu_regex, na=False), 'Score'] *= low_cpu_penalty
        # Penalize integrated GPUs when user wants power
        is_integrated_gpu = gpu_str.str.contains(low_gpu_regex, na=False) & (
            ~gpu_str.str.contains(low_gpu_except, na=False))
        df.loc[is_integrated_gpu & ~dedicated_gpu, 'Score'] *= low_gpu_penalty
        # Aggressively penalize very low RAM
        df.loc[(ram_numeric <= very_low_ram_lim), 'Score'] *= very_low_ram_p
        df.loc[(ram_numeric < low_ram_lim) & (ram_numeric > very_low_ram_lim), 'Score'] *= low_ram_p

        # Bonuses for high-end hardware
        df.loc[dedicated_gpu, 'Score'] += dedicated_gpu_boost
        df.loc[(ram_numeric >= 16.0), 'Score'] += ram_boost_16
        df.loc[(ram_numeric >= 32.0), 'Score'] += ram_boost_32
        df.loc[cpu_str.str.contains(high_cpu_regex, na=False), 'Score'] += high_cpu_boost

    # --- Study / Student Intent ---
    if intents['study']:
        st = sh.get("study", {})
        if intents['gaming']:
            st_g = st.get("gaming_mode", {})
            ram_limit = st_g.get("ram_limit", 16)
            modern_cpu_regex = st_g.get("modern_cpu_regex",
                                        r'i[3579]-1[234]\d{3}|ultra|ryzen\s*[3579]\s*[789]\d{3}|r[3579]-[789]\d{3}')
            very_portable_weight_max = st_g.get("very_portable_weight_max", 2.2)
            very_portable_boost = st_g.get("very_portable_boost", 20.0)
            portable_weight_max = st_g.get("portable_weight_max", 2.5)
            portable_boost = st_g.get("portable_boost", 15.0)
            heavy_boost = st_g.get("heavy_boost", 10.0)
            dedicated_modern_boost = st_g.get("dedicated_modern_boost", 5.0)
            no_dedicated_penalty = st_g.get("no_dedicated_penalty", 0.6)

            high_ram = ram_numeric >= ram_limit
            modern_cpu = cpu_str.str.contains(modern_cpu_regex, na=False)
            very_portable = dedicated_gpu & (weight_numeric > 0.5) & (weight_numeric <= very_portable_weight_max)
            portable = dedicated_gpu & (weight_numeric > 0.5) & (weight_numeric <= portable_weight_max)
            heavy = dedicated_gpu & (weight_numeric > portable_weight_max)

            df.loc[very_portable, 'Score'] += very_portable_boost
            df.loc[portable & ~very_portable, 'Score'] += portable_boost
            df.loc[heavy, 'Score'] += heavy_boost
            df.loc[dedicated_gpu & modern_cpu & high_ram, 'Score'] += dedicated_modern_boost
            df.loc[~dedicated_gpu, 'Score'] *= no_dedicated_penalty
        else:
            st_n = st.get("normal_mode", {})
            good_specs_ram = st_n.get("good_specs_ram", 8)
            lightweight_weight_max = st_n.get("lightweight_weight_max", 1.8)
            lightweight_boost = st_n.get("lightweight_boost", 5.0)
            high_ram_limit = st_n.get("high_ram_limit", 16)
            high_ram_boost = st_n.get("high_ram_boost", 5.0)
            budget_price_min = st_n.get("budget_price_min", 100)
            budget_price_max = st_n.get("budget_price_max", 800)
            budget_boost = st_n.get("budget_boost", 5.0)

            good_specs = (ram_numeric >= good_specs_ram)
            df.loc[(weight_numeric > 0.5) & (
                        weight_numeric <= lightweight_weight_max) & good_specs, 'Score'] += lightweight_boost
            df.loc[(ram_numeric >= high_ram_limit), 'Score'] += high_ram_boost
            df.loc[(price_numeric > budget_price_min) & (price_numeric <= budget_price_max) & (
                        ram_numeric >= good_specs_ram), 'Score'] += budget_boost

    # --- Touchscreen / Convertible Intent (scoring boost) ---
    if intents['touchscreen']:
        if 'Touchscreen' in df.columns:
            ts_col = df['Touchscreen'].astype(bool)
            df.loc[ts_col, 'Score'] += 20.0  # Strong boost for touchscreen laptops
            df.loc[~ts_col, 'Score'] *= 0.55  # Heavy penalty for non-touchscreen
        if 'Is2in1' in df.columns:
            ff_col = df['Is2in1'].astype(bool)
            df.loc[ff_col, 'Score'] += 10.0  # Additional boost for true 2-in-1

    # --- General Hardware Generation Penalties ---
    gp = sh.get("generational_penalties", {})
    cpu_gen1_regex = gp.get("cpu_gen_penalty_1_regex", r'i[3579]-[2345]\d{3}|i[3579]-\d{3}\b')
    cpu_gen1_val = gp.get("cpu_gen_penalty_1_val", 0.80)
    cpu_gen2_regex = gp.get("cpu_gen_penalty_2_regex", r'i[3579]-[67]\d{3}')
    cpu_gen2_val = gp.get("cpu_gen_penalty_2_val", 0.85)
    cpu_gen3_regex = gp.get("cpu_gen_penalty_3_regex", r'i[3579]-[89]\d{3}')
    cpu_gen3_val = gp.get("cpu_gen_penalty_3_val", 0.90)
    ryzen_gen_regex = gp.get("ryzen_gen_penalty_regex",
                             r'ryzen-[3579]-[123]\d{3}|r[3579]-[123]\d{3}|ryzen\s*[3579]\s*[123]\d{3}')
    ryzen_gen_val = gp.get("ryzen_gen_penalty_val", 0.90)

    gpu_gen1_regex = gp.get("gpu_gen_penalty_1_regex", r'gtx-9|gtx-8|gtx-7|gtx-6|geforce-9|geforce-8|geforce-7')
    gpu_gen1_val = gp.get("gpu_gen_penalty_1_val", 0.80)
    gpu_gen2_regex = gp.get("gpu_gen_penalty_2_regex", r'gtx-10')
    gpu_gen2_val = gp.get("gpu_gen_penalty_2_val", 0.85)
    gpu_gen3_regex = gp.get("gpu_gen_penalty_3_regex", r'gtx-16')
    gpu_gen3_val = gp.get("gpu_gen_penalty_3_val", 0.90)
    gpu_gen4_regex = gp.get("gpu_gen_penalty_4_regex", r'rtx-20')
    gpu_gen4_val = gp.get("gpu_gen_penalty_4_val", 0.95)

    df.loc[cpu_str.str.contains(cpu_gen1_regex, na=False), 'Score'] *= cpu_gen1_val
    df.loc[cpu_str.str.contains(cpu_gen2_regex, na=False), 'Score'] *= cpu_gen2_val
    df.loc[cpu_str.str.contains(cpu_gen3_regex, na=False), 'Score'] *= cpu_gen3_val
    df.loc[cpu_str.str.contains(ryzen_gen_regex, na=False), 'Score'] *= ryzen_gen_val

    df.loc[gpu_str.str.contains(gpu_gen1_regex, na=False), 'Score'] *= gpu_gen1_val
    df.loc[gpu_str.str.contains(gpu_gen2_regex, na=False), 'Score'] *= gpu_gen2_val
    df.loc[gpu_str.str.contains(gpu_gen3_regex, na=False), 'Score'] *= gpu_gen3_val
    df.loc[gpu_str.str.contains(gpu_gen4_regex, na=False), 'Score'] *= gpu_gen4_val

    # --- Modern Hardware Boosts ---
    mb = sh.get("modern_boosts", {})
    m_intel_cpu_regex = mb.get("modern_intel_cpu_regex", r'i[3579]-1[234]\d{3}|ultra')
    m_intel_cpu_boost = mb.get("modern_intel_cpu_boost", 5.0)
    m_amd_cpu_regex = mb.get("modern_amd_cpu_regex", r'ryzen\s*[3579]\s*[789]\d{3}|r[3579]-[789]\d{3}')
    m_amd_cpu_boost = mb.get("modern_amd_cpu_boost", 5.0)
    m_apple_cpu_regex = mb.get("modern_apple_cpu_regex", r'm2|m3|m4')
    m_apple_cpu_boost = mb.get("modern_apple_cpu_boost", 5.0)
    m_gpu_regex = mb.get("modern_gpu_regex", r'rtx-40|rtx 40')
    m_gpu_boost = mb.get("modern_gpu_boost", 8.0)

    df.loc[cpu_str.str.contains(m_intel_cpu_regex, na=False), 'Score'] += m_intel_cpu_boost
    df.loc[cpu_str.str.contains(m_amd_cpu_regex, na=False), 'Score'] += m_amd_cpu_boost
    df.loc[cpu_str.str.contains(m_apple_cpu_regex, na=False) & df['Brand'].astype(str).str.contains('Apple', case=False,
                                                                                                    na=False), 'Score'] += m_apple_cpu_boost
    df.loc[gpu_str.str.contains(m_gpu_regex, na=False), 'Score'] += m_gpu_boost

    # --- Soft Brand Preference Boost ---
    preferred_brands = extract_preferred_brands(query_lower)
    if preferred_brands:
        brand_col = df['Brand'].astype(str).str.lower()
        pref_boost = sh.get("preferred_brand_boost", 15.0)
        for b in preferred_brands:
            df.loc[brand_col.str.contains(b, na=False), 'Score'] += pref_boost

    return df


def translate_and_expand_multilingual(query_lower):
    expansions = []
    for eng_word, translations in MULTILINGUAL_MAP.items():
        if any(re.search(rf'\b{t}\b', query_lower) for t in translations):
            expansions.append(eng_word)
    return expansions


def expand_query_via_hf_api(query):
    # Load .env file if HF_TOKEN is not already in the active environment variables
    if not os.getenv("HF_TOKEN"):
        try:
            from dotenv import load_dotenv
            base_dir = os.path.dirname(os.path.abspath(__file__))
            # Load from webapp/, Python/ or root directories
            load_dotenv(os.path.join(base_dir, ".env"))
            load_dotenv(os.path.join(base_dir, "../.env"))
            load_dotenv(os.path.join(base_dir, "../../.env"))
        except ImportError:
            pass

    hf_token = os.getenv("HF_TOKEN")
    if not hf_token:
        return query

    # Use a high-quality public non-gated model
    model_id = "Qwen/Qwen2.5-7B-Instruct"
    api_url = f"https://api-inference.huggingface.co/models/{model_id}"
    headers = {"Authorization": f"Bearer {hf_token}"}

    prompt = (
        f"Task: Translate the user's laptop search query to English if it is in another language, "
        f"and expand it with key search keywords, technical specs, and synonyms. "
        f"Output ONLY the final expanded query string. Do not include explanations, code, or markdown.\n\n"
        f"User Query: {query}\n"
        f"Expanded Query:"
    )

    payload = {
        "inputs": prompt,
        "parameters": {
            "max_new_tokens": 60,
            "temperature": 0.1,
            "return_full_text": False
        }
    }

    try:
        import requests
        response = requests.post(api_url, headers=headers, json=payload, timeout=2.5)
        if response.status_code == 200:
            res_json = response.json()
            if isinstance(res_json, list) and len(res_json) > 0:
                expanded = res_json[0].get("generated_text", "").strip()
                if expanded:
                    expanded = expanded.split("\n")[0].strip()
                    print(f"DEBUG: Expanded query via HF API: '{query}' -> '{expanded}'")
                    return expanded
        else:
            print(
                f"DEBUG: HF API returned status {response.status_code} (e.g. 404/429). Falling back to original query.")
    except Exception as e:
        print(f"HF Inference API Error: {e}")

    return query


def apply_cocos_rigid_filters(df, category_name, base_dir):
    """
    Dynamically loads the prototype JSON file for the category and filters df
    to only keep laptops that satisfy all rigid properties (positive and negative).
    """
    filename = category_name.capitalize() if category_name.lower() != 'everyday' else 'Everyday'
    prototype_path = os.path.join(base_dir, f'../../data/prototypes/{filename}.json')
    if not os.path.exists(prototype_path):
        return df

    try:
        with open(prototype_path, 'r', encoding='utf-8') as f:
            raw_data = json.load(f)

        category_key = list(raw_data.keys())[0]
        concept_data = raw_data[category_key]

        filtered_df = df.copy()

        for col_name, attributes in concept_data.items():
            if col_name not in filtered_df.columns:
                continue

            for attr, val in attributes.items():
                if float(val) >= 1.0:  # Rigid property
                    is_negative = attr.startswith('-')
                    clean_attr = attr.lstrip('-').strip()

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
                        is_true = clean_attr.lower() == 'true'
                        col_vals = filtered_df[col_name].astype(bool)
                        if is_negative:
                            filtered_df = filtered_df[col_vals != is_true]
                        else:
                            filtered_df = filtered_df[col_vals == is_true]
                    else:
                        col_str = filtered_df[col_name].astype(str)
                        if is_negative:
                            filtered_df = filtered_df[
                                ~col_str.str.contains(clean_attr, case=False, na=False, regex=False)]
                        else:
                            filtered_df = filtered_df[
                                col_str.str.contains(clean_attr, case=False, na=False, regex=False)]

        return filtered_df
    except Exception as e:
        print(f"Error applying dynamic COCOS filters for {category_name}: {e}")
        return df


def apply_cocos_rigid_filters_safe(df, category_name, base_dir):
    """
    FIX v2: Safe wrapper around apply_cocos_rigid_filters.
    If the COCOS filter empties the dataframe entirely, we fall back to the
    original df rather than returning 0 results. This prevents the most common
    failure mode where strict prototype constraints wipe the entire result set
    (especially for uncommon/multilingual queries or niche COCOS categories).
    """
    result = apply_cocos_rigid_filters(df, category_name, base_dir)
    if result.empty:
        print(f"DEBUG: COCOS filter '{category_name}' emptied df — skipping to preserve results.")
        return df
    return result


def is_negated(word, query_lower):
    """
    Checks if a word/regex matches a negation pattern in the query within a preceding window.
    Supports English, Italian, Spanish, French, and German.
    Ignores the negation if separated by positive conjunctions (e.g. "but", "ma", "mais").

    FIX v2: Widened the prefix window from 25 to 40 characters to correctly catch
    longer negation constructions like "assolutamente vietati i MacBook" or
    "I absolutely do not want any Apple".
    """
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        # FIX: widened from 25 → 40 chars to catch longer negation phrases
        prefix = query_lower[max(0, start_idx - 40):start_idx]
        for neg in NEGATIONS:
            neg_match = re.search(neg, prefix)
            if neg_match:
                # Check for positive conjunctions between negation and the word
                neg_end = neg_match.end()
                intermediate = prefix[neg_end:]
                if any(re.search(conj, intermediate) for conj in CONJUNCTIONS):
                    continue
                return True
    return False


def is_preferred(word, query_lower):
    """
    Checks if a word/regex is associated with a soft preference in the query.
    Supports English, Italian, Spanish, French, and German.
    """
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        prefix = query_lower[max(0, start_idx - 25):start_idx]
        for pref in PREFERENCES:
            if re.search(pref, prefix):
                return True
    return False


def extract_preferred_brands(query_lower):
    """
    Extracts brand names that the user expressed a soft preference for.
    """
    preferred = []
    for b in BRANDS:
        if re.search(rf'\b{b}\b', query_lower):
            if is_preferred(b, query_lower):
                preferred.append(b)
    if re.search(r'\b(macbook|mac)\b', query_lower):
        if is_preferred('macbook', query_lower) or is_preferred('mac', query_lower):
            if 'apple' not in preferred:
                preferred.append('apple')
    return preferred


def extract_and_apply_text_filters(query_lower, df):
    filtered_df = df.copy()

    # 1. Brands
    query_for_brands = query_lower
    for typo, correct in BRAND_MISSPELLINGS.items():
        query_for_brands = re.sub(rf'\b{typo}\b', correct, query_for_brands)

    positive_brands = []
    negative_brands = []

    for b in BRANDS:
        if re.search(rf'\b{b}\b', query_for_brands):
            if is_negated(b, query_for_brands):
                negative_brands.append(b)
            elif is_preferred(b, query_for_brands):
                # Soft preference - skip adding to positive hard filters
                pass
            else:
                positive_brands.append(b)

    if re.search(r'\b(macbook|mac)\b', query_for_brands):
        if is_negated('macbook', query_for_brands) or is_negated('mac', query_for_brands):
            if 'apple' not in negative_brands:
                negative_brands.append('apple')
        elif is_preferred('macbook', query_for_brands) or is_preferred('mac', query_for_brands):
            # Soft preference - skip adding to positive hard filters
            pass
        else:
            if 'apple' not in positive_brands and 'apple' not in negative_brands:
                positive_brands.append('apple')

    if positive_brands:
        brand_regex = '|'.join(positive_brands)
        filtered_df = filtered_df[filtered_df['Brand'].astype(str).str.lower().str.contains(brand_regex, na=False)]
    if negative_brands:
        for b in negative_brands:
            filtered_df = filtered_df[~filtered_df['Brand'].astype(str).str.lower().str.contains(b, na=False)]

    # 2. OS
    for os_name, config in OS_PATTERNS.items():
        keywords = config["keywords"]
        db_filter = config["db_filter"]
        pattern = r'\b(' + '|'.join(re.escape(k) for k in keywords) + r')\b'
        if re.search(pattern, query_lower):
            # check if negated
            negated = any(is_negated(k, query_lower) for k in keywords)
            if negated:
                filtered_df = filtered_df[~filtered_df['OS'].astype(str).str.lower().str.contains(db_filter, na=False)]
            else:
                filtered_df = filtered_df[filtered_df['OS'].astype(str).str.lower().str.contains(db_filter, na=False)]

    # 3. RAM
    ram_cfg = SPEC_PATTERNS.get("ram", {})
    ram_regex = ram_cfg.get("ram_regex",
                            r'\b(\d+)\s*(?:gb\s*ram|go\s*ram|ram|giga|go)\b|\b(?:ram|mémoire|memoria|arbeitsspeicher)\s*(\d+)\s*(?:gb|go)\b')
    ram_match = re.search(ram_regex, query_lower)
    if not ram_match:
        gen_gb_regex = ram_cfg.get("generic_gb_regex", r'\b(\d+)\s*(?:gb|go)\b')
        generic_gb = re.findall(gen_gb_regex, query_lower)
        valid_sizes = ram_cfg.get("valid_sizes", [4, 8, 12, 16, 24, 32, 64])
        for g in generic_gb:
            val = int(g)
            if val in valid_sizes:
                filtered_df = filtered_df[pd.to_numeric(filtered_df.get('RAM', 0), errors='coerce') == val]
                break
    else:
        val = int(ram_match.group(1) or ram_match.group(2))
        filtered_df = filtered_df[pd.to_numeric(filtered_df.get('RAM', 0), errors='coerce') == val]

    # 4. Storage
    storage_cfg = SPEC_PATTERNS.get("storage", {})
    tb_regex = storage_cfg.get("tb_regex", r'\b(\d+)\s*(?:tb|to|tera)\b')
    tb_match = re.search(tb_regex, query_lower)
    if tb_match:
        val = int(tb_match.group(1))
        filtered_df = filtered_df[filtered_df.get('Storage', pd.Series(dtype=str)).astype(str).str.lower().str.contains(
            rf'\b{val}\s*(?:tb|to)\b|\b{val}(?:tb|to)\b', na=False)]
    else:
        gen_gb_regex = storage_cfg.get("generic_gb_regex", r'\b(\d+)\s*(?:gb|go)\b')
        generic_gb = re.findall(gen_gb_regex, query_lower)
        valid_sizes = storage_cfg.get("valid_sizes", [128, 256, 512])
        for g in generic_gb:
            val = int(g)
            if val in valid_sizes:
                filtered_df = filtered_df[
                    filtered_df.get('Storage', pd.Series(dtype=str)).astype(str).str.lower().str.contains(
                        rf'\b{val}\s*(?:gb|go)\b|\b{val}(?:gb|go)\b', na=False)]
                break

    # 5. Screen Size
    screen_cfg = SPEC_PATTERNS.get("screen_size", {})
    screen_regex = screen_cfg.get("regex", r'\b(\d+(?:\.\d+)?)\s*(?:inch|pollici|pouces|pulgadas|zoll|")')
    screen_match = re.search(screen_regex, query_lower)
    if screen_match:
        val = float(screen_match.group(1))
        screen_numeric = pd.to_numeric(filtered_df.get('ScreenSize', 0), errors='coerce')
        filtered_df = filtered_df[(screen_numeric >= val - 0.5) & (screen_numeric <= val + 0.5)]

    # 6. CPU Family
    for cpu_cfg in CPU_FAMILY_PATTERNS:
        q_pattern = cpu_cfg["query_pattern"]
        db_pattern = cpu_cfg["db_pattern"]
        neg_triggers = cpu_cfg["negation_triggers"]

        if re.search(q_pattern, query_lower):
            # Check if any of the negation triggers are negated
            negated = any(is_negated(t, query_lower) for t in neg_triggers)
            if negated:
                filtered_df = filtered_df[
                    ~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(db_pattern,
                                                                                                       na=False)]
            else:
                filtered_df = filtered_df[
                    filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(db_pattern,
                                                                                                      na=False)]
            break

    # 7. Form Factor
    for col, pattern in FORM_FACTORS.items():
        if re.search(pattern, query_lower):
            if col in filtered_df.columns:
                filtered_df = filtered_df[filtered_df[col].astype(bool) == True]

    # 7b. GPU Type / Dedicated GPU Negation
    search_pattern = GPU_NEGATIONS.get("search_pattern",
                                       r'\b(dedicated\s*gpu|scheda\s*video\s*dedicata|gpu\s*dedicata|dedicated\s*graphics|tarjeta\s*gráfica\s*dedicada|carte\s*graphique\s*dédiée|dedizierte\s*grafikkarte)\b')
    if re.search(search_pattern, query_lower):
        neg_triggers = GPU_NEGATIONS.get("negation_trigger_words", ["gpu", "scheda", "tarjeta", "carte", "grafikkarte"])
        if any(is_negated(t, query_lower) for t in neg_triggers):
            filtered_df = filtered_df[filtered_df['DedicatedGPU'].astype(bool) == False]

    # 8. Max Budget Extraction
    budget_regex = BUDGET_PATTERNS.get("budget_regex",
                                       r'\b(?:under|less than|max|massimo|sotto|sotto i|budget|budget di|menos de|máximo|presupuesto|presupuesto de|moins de|maximum|budget de|sous|unter|weniger als|maximal|budget von)\s*(?:€|\$)?\s*(\d+)\b')
    budget_match = re.search(budget_regex, query_lower)
    if budget_match:
        max_price = float(budget_match.group(1))
        price_col = pd.to_numeric(filtered_df.get('Price', 0), errors='coerce').fillna(0)
        filtered_df = filtered_df[(price_col > 0) & (price_col <= max_price)]

    return filtered_df


def perform_semantic_search(query, client_filters, df, embedding_model, laptop_embeddings):
    """
    Performs AI semantic search using SentenceTransformer embeddings, combined with
    heuristic rules matching search intent and percentage-based data-quality penalties.
    """
    if df is None or df.empty:
        return pd.DataFrame()

    # 0. Try to expand query via HF Serverless API if enabled and token is present
    if USE_HF_INFERENCE_API:
        expanded_query = expand_query_via_hf_api(query)
    else:
        # Perform local multilingual dictionary-based query expansion
        local_tags = translate_and_expand_multilingual(query.lower())
        if local_tags:
            expanded_query = f"{query} {' '.join(local_tags)}"
            print(f"DEBUG: Locally expanded multilingual query: '{query}' -> '{expanded_query}'")
        else:
            expanded_query = query

    # 1. Encode query and calculate cosine similarity (utilize simple query cache for 0ms repeated responses)
    query_embedding = get_cached_query_embedding(expanded_query, embedding_model)

    dot_product = np.dot(laptop_embeddings, query_embedding)
    embeddings_norm = np.linalg.norm(laptop_embeddings, axis=1)
    query_norm = np.linalg.norm(query_embedding)
    similarities = dot_product / (embeddings_norm * query_norm + 1e-8)

    # Assign base Score in a 30-90 range.
    df = df.copy()
    SIM_MIN, SIM_MAX = 0.10, 0.65
    SCORE_MIN, SCORE_MAX = 30.0, 90.0
    clipped = np.clip(similarities, SIM_MIN, SIM_MAX)
    normalized = (clipped - SIM_MIN) / (SIM_MAX - SIM_MIN)
    df['Score'] = (SCORE_MIN + normalized * (SCORE_MAX - SCORE_MIN)).round(2)

    # 2. Filter out laptops with unknown/zero prices globally
    price_col = pd.to_numeric(df.get('Price', 0), errors='coerce').fillna(0)
    df = df[price_col >= 1.0]

    # Prepare safe, normalized strings
    query_lower = query.lower()

    # ==========================================
    # Apply Explicit Text Filters (Hard constraints)
    # ==========================================
    extracted_df = extract_and_apply_text_filters(query_lower, df)
    if not extracted_df.empty:
        df = extracted_df

    # FIX v2: Re-enforce OS/brand negations explicitly after text filters.
    # The text filter runs on the pre-intent df and can occasionally miss negated OS
    # phrases due to tokenization edge cases. This guard re-applies OS exclusions
    # directly on the post-filter df so Chromebook/Apple never slip through when
    # the user explicitly excluded them.
    for os_name, config in OS_PATTERNS.items():
        keywords = config["keywords"]
        db_filter = config["db_filter"]
        pattern = r'\b(' + '|'.join(re.escape(k) for k in keywords) + r')\b'
        if re.search(pattern, query_lower):
            if any(is_negated(k, query_lower) for k in keywords):
                df = df[~df['OS'].astype(str).str.lower().str.contains(db_filter, na=False)]

    # Also re-enforce brand negations (covers "no Mac", "niente apple", etc.)
    query_for_brands = query_lower
    for typo, correct in BRAND_MISSPELLINGS.items():
        query_for_brands = re.sub(rf'\b{typo}\b', correct, query_for_brands)

    for b in BRANDS:
        if re.search(rf'\b{b}\b', query_for_brands) and is_negated(b, query_for_brands):
            df = df[~df['Brand'].astype(str).str.lower().str.contains(b, na=False)]
    # Handle mac/macbook alias → apple negation
    if re.search(r'\b(macbook|mac)\b', query_for_brands):
        if is_negated('macbook', query_for_brands) or is_negated('mac', query_for_brands):
            df = df[~df['Brand'].astype(str).str.lower().str.contains('apple', na=False)]

    # Detect user search intents
    intents = detect_search_intents(query_lower)

    # ==========================================
    # Strict Category Filtering (Ontology COCOS Respect)
    # FIX v2: All COCOS calls now use apply_cocos_rigid_filters_safe() which
    # falls back to the original df if the filter would return 0 results.
    # ==========================================
    base_dir = os.path.dirname(os.path.abspath(__file__))
    sh = SCORING_HEURISTICS

    if intents['gaming']:
        df = apply_cocos_rigid_filters_safe(df, 'Gaming', base_dir)

    if intents['workstation']:
        cw = sh.get("creative_workstation", {})
        ws_keywords = cw.get("explicit_workstation_keywords", ['workstation', 'work-station', 'calcolo pesante'])
        explicit_workstation = any(k in query_lower for k in ws_keywords)
        if explicit_workstation:
            df = apply_cocos_rigid_filters_safe(df, 'Workstation', base_dir)
        else:
            # Software-triggered (autocad, revit, etc.) — use Creative filters which are less restrictive
            df = apply_cocos_rigid_filters_safe(df, 'Creative', base_dir)

    if intents['creative']:
        df = apply_cocos_rigid_filters_safe(df, 'Creative', base_dir)

    if intents['study']:
        df = apply_cocos_rigid_filters_safe(df, 'Education', base_dir)

    if intents['portability']:
        df = apply_cocos_rigid_filters_safe(df, 'Travel', base_dir)
        port = sh.get("portability", {})
        screen_lim = port.get("travel_screen_limit", 14.5)
        weight_lim = port.get("travel_weight_limit", 1.5)
        weight_temp = pd.to_numeric(df.get('ItemWeightKg', 2.0), errors='coerce').fillna(2.0)
        screen_temp = pd.to_numeric(df.get('ScreenSize', 0.0), errors='coerce').fillna(0.0)

        # FIX v2: Graduated fallback for the portability hard filter.
        # First try strict (screen <= limit AND weight <= limit).
        # If that empties the df, relax to weight-only with a slightly looser cap.
        # This prevents "0 results" for valid travel queries while still preferring
        # truly lightweight machines.
        strict = df[(screen_temp <= screen_lim) & (weight_temp <= weight_lim)]
        if not strict.empty:
            df = strict
        else:
            relaxed_weight = port.get("travel_weight_limit_relaxed", 1.8)
            relaxed = df[weight_temp <= relaxed_weight]
            if not relaxed.empty:
                df = relaxed
            else:
                # Last resort: keep all but apply a heavy scoring penalty for heavy laptops
                print(f"DEBUG: Portability filter fully relaxed — applying penalty-only mode.")

    if intents['office']:
        df = apply_cocos_rigid_filters_safe(df, 'Office', base_dir)

    if intents['professional']:
        df = apply_cocos_rigid_filters_safe(df, 'Professional', base_dir)

    if intents['everyday']:
        df = apply_cocos_rigid_filters_safe(df, 'Everyday', base_dir)

    # FIX v2: Touchscreen / convertible hard filter.
    # Applied after COCOS so it works on already-filtered results.
    # Only enforced if the Touchscreen column exists in the dataset.
    if intents['touchscreen'] and 'Touchscreen' in df.columns:
        ts_filtered = df[df['Touchscreen'].astype(bool) == True]
        if not ts_filtered.empty:
            df = ts_filtered
            print(f"DEBUG: Touchscreen hard filter applied — {len(df)} results remain.")
        else:
            print(f"DEBUG: Touchscreen hard filter would empty df — skipping (scoring penalty applied instead).")

    # Prepare helper series after filtering to ensure index alignment
    cpu_str = df['CPU'].astype(str).str.lower() if 'CPU' in df.columns else pd.Series("", index=df.index)
    gpu_str = df['GPU'].astype(str).str.lower() if 'GPU' in df.columns else pd.Series("", index=df.index)
    os_str = df['OS'].astype(str).str.lower() if 'OS' in df.columns else pd.Series("", index=df.index)
    model_str = df['Model'].astype(str).str.lower() if 'Model' in df.columns else pd.Series("", index=df.index)
    storage_str = df['Storage'].astype(str).str.lower() if 'Storage' in df.columns else pd.Series("", index=df.index)

    # Clean numeric columns globally up-front
    current_year = pd.Timestamp.now().year
    ram_numeric = pd.to_numeric(df.get('RAM', 8.0), errors='coerce').fillna(8.0)
    weight_numeric = pd.to_numeric(df.get('ItemWeightKg', 2.0), errors='coerce').fillna(2.0)
    price_numeric = pd.to_numeric(df.get('Price', 1000.0), errors='coerce').fillna(1000.0)
    year_numeric = pd.to_numeric(df.get('Year', current_year), errors='coerce').fillna(current_year)
    dedicated_gpu = df.get('DedicatedGPU', pd.Series([False] * len(df), index=df.index)).fillna(False).astype(bool)

    # ==========================================
    # 2. DATA QUALITY PERCENTAGE PENALTIES
    # ==========================================
    is_chromebook = os_str.str.contains('chrome', na=False) | model_str.str.contains('chromebook', na=False)
    df = apply_data_quality_penalties(df, cpu_str, ram_numeric, storage_str, year_numeric, current_year, is_chromebook)

    # ==========================================
    # 3. Hybrid Intent Scoring Heuristics
    # ==========================================
    df = apply_hybrid_scoring_heuristics(
        df, query_lower, cpu_str, gpu_str, ram_numeric, weight_numeric, price_numeric, dedicated_gpu,
        is_chromebook, intents
    )

    # Clip final values strictly to 0-100 range
    df['Score'] = df['Score'].clip(0.0, 100.0).round(2)

    # ==========================================
    # 4. Apply Budget and Advanced Filters
    # ==========================================
    if client_filters:
        budget = client_filters.get('budget')
        if budget:
            min_price = float(budget.get('min', 0))
            max_price = float(budget.get('max', 100000))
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
            cpu_val_str = str(cpu_val).lower().strip()
            if cpu_val_str.startswith('ryzen'):
                cpu_val_mapped = cpu_val_str.replace('ryzen', 'r')
            else:
                cpu_val_mapped = cpu_val_str
            df = df[df['CPU'].astype(str).str.contains(cpu_val_mapped, case=False, na=False)]

        gpu_val = client_filters.get('graphics')
        if gpu_val:
            gpu_val_lower = str(gpu_val).lower().strip()
            gpu_filters = sh.get("gpu_filters", {})
            if gpu_val_lower in gpu_filters:
                gpu_regex = gpu_filters[gpu_val_lower]
                df = df[df['GPU'].astype(str).str.contains(gpu_regex, case=False, na=False, regex=True)]
            else:
                df = df[df['GPU'].astype(str).str.contains(gpu_val, case=False, na=False)]

        store_val = client_filters.get('store')
        if store_val:
            df = df[df['Store'].astype(str).str.contains(store_val, case=False, na=False)]

    if df.empty:
        df = df.copy()
        df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'], inplace=True, errors='ignore')
        return df

    # Filter by affinity score threshold (Score >= 50.0)
    df = df[df['Score'] >= 50.0]
    if df.empty:
        df = df.copy()
        df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'], inplace=True, errors='ignore')
        return df

    # 5. Clean up, format columns, and sort
    df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'], inplace=True, errors='ignore')

    df['Price_is_zero'] = (df['Price'] == 0.0).astype(int)
    df.sort_values(
        by=['Score', 'Price_is_zero', 'Price', 'Year'],
        ascending=[False, True, True, False],
        inplace=True
    )
    df.drop(columns=['Price_is_zero'], inplace=True, errors='ignore')

    return df.copy()