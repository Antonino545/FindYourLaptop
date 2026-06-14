import os
import json
import numpy as np
import pandas as pd
import re

# Set this to True to enable query translation/expansion via Hugging Face Serverless API.
# Set to False to run completely locally (CPU-only, no API calls, no rate limits).
USE_HF_INFERENCE_API = False

# Simple cache to hold query embeddings
_QUERY_EMBEDDING_CACHE = {}
_MAX_CACHE_SIZE = 128


def get_cached_query_embedding(query, embedding_model):
    if query in _QUERY_EMBEDDING_CACHE:
        return _QUERY_EMBEDDING_CACHE[query]

    if len(_QUERY_EMBEDDING_CACHE) >= _MAX_CACHE_SIZE:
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
            pass
    return default_val if default_val is not None else []


def _load_reference_dict(filename):
    return _load_reference_list(filename, default_val={})


BRANDS = _load_reference_list("brands.json",
                              ["apple", "lenovo", "dell", "hp", "asus", "acer", "msi", "razer", "sager", "lg",
                               "microsoft", "gigabyte", "samsung"])
BRAND_MISSPELLINGS = _load_reference_dict("brand_misspellings.json")

# Ensure core multi-lingual negations are ALWAYS present for robust negation matching
NEGATIONS = _load_reference_list("negations.json", [])
_essential_negations = [
    r'\bno\b', r'\bnon\b', r'\bniente\b', r'\bsenza\b', r'\bwithout\b',
    r'\bzero\b', r'\bvietat', r'\besclus', r'\banti', r'\bexclude\b',
    r'\bavoid\b', r'\bskip\b', r'\bnever\b', r'\bdon\'t\b', r'\bdo not\b'
]
for cn in _essential_negations:
    if cn not in NEGATIONS:
        NEGATIONS.append(cn)

CONJUNCTIONS = _load_reference_list("conjunctions.json")
PREFERENCES = _load_reference_list("preferences.json")

OS_PATTERNS = _load_reference_dict("os_patterns.json")
if not OS_PATTERNS:
    OS_PATTERNS = {
        "windows": {"keywords": ["windows", "win"], "db_filter": "windows"},
        "mac": {"keywords": ["mac", "macos", "osx", "macbook"], "db_filter": "mac"},
        "chrome": {"keywords": ["chrome", "chromebook", "chromeos"], "db_filter": "chrome"}
    }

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
    base_dir = os.path.dirname(os.path.abspath(__file__))
    keywords_dir = os.path.join(base_dir, "reference", "keywords")
    keywords = {}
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


INTENT_KEYWORDS = _load_intent_keywords()

_AI_STUDY_PATTERNS = [
    r'machine\s*learning', r'deep\s*learning', r'neural\s*network',
    r'ai\s*train', r'train.*model', r'artificial\s*intel',
    r'data\s*science', r'computer\s*science', r'computer\s*sicence',
    r'informatica', r'intelligenza\s*artificiale', r'inteligenza\s*artiiciale',
    r'inteligencia\s*artificial', r'intelligence\s*artificielle',
    r'apprentissage\s*automatique', r'künstliche\s*intelligenz',
    r'maschinelles\s*lernen', r'pytorch', r'tensorflow', r'keras', r'cuda', r'gpu\s*train',
]

_TOUCHSCREEN_PATTERNS = [
    r'\btouch\s*screen\b', r'\btouchscreen\b', r'\btouch\b',
    r'\bstylus\b', r'\bstilo\b', r'\bpenna\b', r'\b2[\s\-]?in[\s\-]?1\b',
    r'\btwo[\s\-]?in[\s\-]?one\b', r'\bconvertible\b', r'\bconvertibile\b',
    r'\btavoletta\s*grafica\b', r'\btavoletta\b', r'\bipad\s*like\b',
    r'\bcome\s*un\s*ipad\b', r'\bflip\b', r'\b360\b', r'\btáctil\b',
    r'\bpantalla\s*tactil\b', r'\btactile\b', r'\bécran\s*tactile\b',
    r'\bberührungsbildschirm\b', r'\bzeichnen\b', r'\bdisegnare\b',
    r'\bdibujar\b', r'\bdessiner\b', r'\bdigital\s*art\b', r'\barte\s*digitale\b',
    r'\billustraz', r'\billustrat',
]


# ==========================================
# Refactored Helper Functions
# ==========================================

def safe_bool(series):
    """Safely converts string columns ('False', 'True') to booleans."""
    return series.astype(str).str.strip().str.lower().isin(['true', '1', 'yes', 't', 'y'])


# ==========================================
# Tag → keyword mappings (UI-facing tags)
# ==========================================
_TAG_KEYWORDS = {
    # UI tag: "Gaming"
    'gaming': [
        'game', 'gaming', 'gioc', 'giocare', 'giochi', 'gioco',
        'fortnite', 'minecraft', 'cyberpunk', 'gta', 'cod', 'call of duty',
        'valorant', 'league of legends', 'lol', 'cs2', 'csgo', 'fps',
        'moba', 'rpg', 'mmo', 'esport', 'streamer', 'twitch', 'nvidia',
        'geforce', 'rtx', 'gtx', 'rx ', 'radeon', 'refresh rate',
        'hz', '144hz', '165hz', '240hz',
    ],
    # UI tag: "Dev & CAD"
    'workstation': [
        'workstation', 'cad', '3d', 'rendering', 'render', 'sviluppo',
        'compile', 'compilazione', 'programmazione', 'code', 'coding',
        'developer', 'sviluppatore', 'blender', 'autocad', 'solidworks',
        'fusion 360', 'inventor', 'maya', 'houdini', 'unreal', 'unity',
        'ide', 'visual studio', 'xcode', 'virtual machine', 'vm',
        'docker', 'kubernetes', 'devops', 'backend', 'frontend',
        'full stack', 'data science', 'machine learning', 'deep learning',
        'neural network', 'ai train', 'artificial intel', 'pytorch',
        'tensorflow', 'keras', 'cuda', 'informatica',
        'intelligenza artificiale', 'inteligenza',
    ],
    # UI tag: "Design & Editing"
    'creative': [
        'grafica', 'video', 'montaggio', 'photoshop', 'premiere',
        'creative', 'creativ', 'edit', 'disegn', 'audio', 'design',
        'illustrator', 'after effects', 'lightroom', 'davinci', 'resolve',
        'final cut', 'logic pro', 'ableton', 'music production',
        'produzione musicale', 'fotografo', 'photographer', 'foto', 'photo',
        'color grading', 'motion graphic', 'animazione', 'animation',
        'content creator', 'youtuber', 'podcast',
    ],
    # UI tag: "Office & Business"
    'office': [
        'office', 'ufficio', 'word', 'excel', 'scrivere', 'lavoro',
        'work', 'business', 'documenti', 'powerpoint', 'outlook',
        'teams', 'zoom', 'email', 'spreadsheet', 'presentazione',
        'presentazione', 'riunioni', 'meeting', 'smartworking',
        'smart working', 'telelavoro', 'remote work', 'contabilità',
        'accounting', 'amministrazione', 'administration',
    ],
    # UI tag: "Travel & Battery"
    'portability': [
        'batteria', 'leggero', 'portabile', 'viaggio', 'battery',
        'light', 'travel', 'portable', 'autonomia', 'lightweight',
        'compact', 'compatto', 'slim', 'thin', 'sottile',
        'pendolare', 'commute', 'zaino', 'backpack', 'aereo', 'flight',
        'mobilità', 'mobility', 'on the go', 'fuori casa',
    ],
    # UI tag: "Budget Friendly"
    'budget': [
        'economico', 'economica', 'risparmio', 'budget', 'low cost',
        'poca spesa', 'cheap', 'affordable', 'sotto i', 'meno di',
        'under', 'less than', 'entry level', 'entry-level',
        'conveniente', 'spendere poco', 'poco', 'prezzo basso',
        'costo basso', 'basso costo', 'inexpensive',
    ],
    # UI tag: "High Performance"
    'power': [
        'potente', 'prestazioni', 'veloce', 'massimo', 'premium',
        'top', 'potenza', 'high-end', 'fast', 'powerful', 'performance',
        'high performance', 'best', 'migliore', 'pro', 'ultra',
        'flagship', 'top di gamma', 'no compromessi', 'senza limiti',
        'massima potenza', 'fastest', 'top performance',
    ],
    # Legacy/internal intents kept for scoring logic compatibility
    'study': [
        'studio', 'studente', 'student', 'università', 'university',
        'scuola', 'school', 'college', 'tesi', 'thesis', 'appunti',
        'notes', 'lecture', 'lezione', 'homework',
    ],
    'media': [
        'netflix', 'streaming', 'film', 'movie', 'youtube', 'musica',
        'music', 'entertainment', 'intrattenimento', 'serie', 'show',
    ],
    'professional': [
        'professional', 'professionale', 'enterprise', 'corporate',
        'azienda', 'company', 'vPro', 'thinkpad', 'latitude', 'elitebook',
    ],
    'everyday': [
        'everyday', 'quotidiano', 'uso comune', 'uso quotidiano',
        'tuttofare', 'general', 'generico', 'basic', 'normale',
        'semplice', 'simple',
    ],
    'battery': [
        'batteria', 'autonomia', 'battery life', 'long battery',
        'lunga autonomia', 'tutto il giorno', 'all day', 'durata',
    ],
    'touchscreen': [
        'touchscreen', 'touch screen', 'touch', '2 in 1', '2-in-1',
        'convertible', 'convertibile', 'stylus', 'penna', 'tablet mode',
    ],
}

_UI_TAG_TO_INTENTS = {
    'gaming': ['gaming'],
    'dev cad': ['workstation'],
    'dev & cad': ['workstation'],
    'development': ['workstation'],
    'coding': ['workstation'],
    'design editing': ['creative'],
    'design & editing': ['creative'],
    'creative': ['creative'],
    'office business': ['office'],
    'office & business': ['office'],
    'business': ['office', 'professional'],
    'travel battery': ['portability', 'battery'],
    'travel & battery': ['portability', 'battery'],
    'battery life': ['battery', 'portability'],
    'budget friendly': ['budget'],
    'high performance': ['power'],
    'study': ['study'],
    'student': ['study'],
    'university': ['study'],
    'media entertainment': ['media', 'everyday'],
    'media & entertainment': ['media', 'everyday'],
    'touch 2 in 1': ['touchscreen'],
    'touch & 2 in 1': ['touchscreen'],
    'professional': ['professional'],
    'everyday': ['everyday'],
}


def normalize_ui_tag(tag):
    tag = str(tag).lower()
    tag = re.sub(r'[^\w\s&-]', ' ', tag)
    tag = tag.replace('-', ' ')
    tag = re.sub(r'\s+', ' ', tag).strip()
    return tag


def apply_ui_tag_intents(intents, tags):
    for raw_tag in tags or []:
        normalized = normalize_ui_tag(raw_tag)
        for tag_key, intent_names in _UI_TAG_TO_INTENTS.items():
            if tag_key in normalized:
                for intent_name in intent_names:
                    if intent_name in intents:
                        intents[intent_name] = True

    if intents.get('workstation'):
        intents['creative'] = False

    return intents


def detect_search_intents(query_lower):
    def _match(tag):
        kws = _TAG_KEYWORDS.get(tag, []) + INTENT_KEYWORDS.get(tag, [])
        return any(k in query_lower for k in kws)

    intents = {
        'gaming':       _match('gaming'),
        'workstation':  _match('workstation') or 'workstation' in query_lower,
        'creative':     _match('creative'),
        'study':        _match('study'),
        'portability':  _match('portability'),
        'media':        _match('media'),
        'budget':       _match('budget'),
        'office':       _match('office'),
        'professional': _match('professional'),
        'everyday':     _match('everyday'),
        'battery':      _match('battery'),
        'power':        _match('power'),
        'touchscreen':  False,
    }

    intents['touchscreen'] = any(re.search(p, query_lower) for p in _TOUCHSCREEN_PATTERNS)

    is_ai_study = intents['study'] and any(re.search(p, query_lower) for p in _AI_STUDY_PATTERNS)
    is_direct_ai = any(re.search(p, query_lower) for p in _AI_STUDY_PATTERNS)

    if is_ai_study or (is_direct_ai and not intents['gaming']):
        intents['power'] = True
        if not intents['gaming']:
            intents['workstation'] = True

    # "Dev & CAD" tag wins over "Design & Editing" when both fire
    if intents['workstation']:
        intents['creative'] = False

    return intents


def apply_data_quality_penalties(df, cpu_str, ram_numeric, storage_str, year_numeric, current_year, is_chromebook):
    unknown_count = pd.Series(0, index=df.index)
    for col in ['CPU', 'GPU', 'RAM', 'Storage']:
        if col in df.columns:
            col_str = df[col].astype(str).str.lower()
            is_unknown = col_str.isin(['unknown', 'nan', 'n/a', 'none', '']) | df[col].isna()
            unknown_count += is_unknown.astype(int)

    df['Score'] *= (0.85 ** unknown_count)

    is_tiny_storage = storage_str.str.contains(r'\b(?:16|32|64)\s*gb\b|\b(?:16|32|64)gb\b', na=False)
    df.loc[is_tiny_storage & ~is_chromebook, 'Score'] *= 0.75
    df.loc[is_tiny_storage & is_chromebook, 'Score'] *= 0.90

    is_low_ram = ram_numeric <= 4.0
    df.loc[is_low_ram & ~is_chromebook, 'Score'] *= 0.70
    df.loc[is_low_ram & is_chromebook, 'Score'] *= 0.90

    device_age = current_year - year_numeric
    age_penalty_pct = np.clip((device_age - 2) * 0.05, 0.0, 0.25)
    df['Score'] *= (1.0 - age_penalty_pct)

    return df


def apply_hybrid_scoring_heuristics(
        df, query_lower, cpu_str, gpu_str, ram_numeric, weight_numeric, price_numeric, dedicated_gpu,
        is_chromebook, intents
):
    sh = SCORING_HEURISTICS

    if intents['gaming']:
        no_ded_gpu = ~dedicated_gpu
        df.loc[no_ded_gpu, 'Score'] *= 0.5
        df.loc[cpu_str.str.contains(r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12', na=False), 'Score'] *= 0.4
        is_low_gpu = gpu_str.str.contains(r'intel|uhd|iris|integrated|amd graphics|radeon graphics', na=False) & (
            ~gpu_str.str.contains(r'780m|680m', na=False))
        df.loc[is_low_gpu & no_ded_gpu, 'Score'] *= 0.5

    if intents['creative'] or intents['workstation']:
        df.loc[cpu_str.str.contains(r'celeron|pentium|atom|a4|a6|a8', na=False), 'Score'] *= 0.5
        df.loc[ram_numeric < 16.0, 'Score'] *= 0.4

        # Heavy creative penalty: Crush Apple base models and extremely low RAM for 3D/Video
        is_apple = df['Brand'].astype(str).str.lower().str.contains('apple', na=False)
        heavy_creative = [r'\bvideo\b', r'\brender', r'\b3d\b', r'\bpro\b', r'\bpesant', r'\bheavy\b', r'\bpesado\b',
                          r'\blourd\b']
        if any(re.search(w, query_lower) for w in heavy_creative):
            df.loc[is_apple & (ram_numeric < 16.0), 'Score'] = 0.0
            df.loc[ram_numeric < 16.0, 'Score'] *= 0.2

        df.loc[dedicated_gpu, 'Score'] += 10.0
        df.loc[(ram_numeric >= 16.0), 'Score'] += 8.0
        df.loc[(ram_numeric >= 32.0), 'Score'] += 5.0
        df.loc[cpu_str.str.contains(r'i7|i9|r7|r9|m[1234]\s*(?:pro|max)|ultra', na=False), 'Score'] += 5.0

    if intents['portability']:
        df.loc[(weight_numeric > 0.1) & (weight_numeric <= 1.5), 'Score'] *= 1.15

        # Expanded commute words including Spanish/German
        commute_words = [r'\bcommut', r'\bpendolar', r'\btrain\b', r'\btreno\b', r'\btren\b', r'\bzug\b', r'\bzaino\b',
                         r'\bmochila\b', r'\bbackpack\b', r'\bviagg', r'\bviaj', r'\baereo\b', r'\bflight\b']
        is_commuter = any(re.search(w, query_lower) for w in commute_words)

        if is_commuter:
            df.loc[weight_numeric > 1.45, 'Score'] = 0.0
            hungry = r'h\b|hx\b|i9|ryzen\s*9'
            df.loc[cpu_str.str.contains(hungry, na=False), 'Score'] *= 0.2
        else:
            df.loc[weight_numeric > 1.6, 'Score'] = 0.0

    if intents['media']:
        df.loc[is_chromebook, 'Score'] += 15.0
        df.loc[(price_numeric > 100) & (price_numeric <= 600) & ~is_chromebook, 'Score'] += 5.0
        df.loc[(weight_numeric > 2.4) & ~is_chromebook, 'Score'] *= 0.90

    if intents['budget']:
        df.loc[(price_numeric > 0) & (price_numeric <= 550) & (ram_numeric >= 8.0), 'Score'] += 12.0
        df.loc[(price_numeric > 1200) & (price_numeric > 0), 'Score'] *= 0.5
        df.loc[price_numeric == 0, 'Score'] *= 0.8

    if intents['battery']:
        df.loc[cpu_str.str.contains(r'm1|m2|m3|m4|snapdragon|arm', na=False), 'Score'] += 15.0
        df.loc[cpu_str.str.contains(r'u\b', na=False) & ~cpu_str.str.contains(r'h\b', na=False), 'Score'] += 10.0
        df.loc[cpu_str.str.contains(r'h\b|hx\b', na=False), 'Score'] *= 0.85

    if intents['power']:
        df.loc[cpu_str.str.contains(r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12|mediatek|intel-core-2-duo',
                                    na=False), 'Score'] *= 0.3
        is_integrated_gpu = gpu_str.str.contains(r'intel|uhd|iris|integrated|amd graphics|radeon graphics',
                                                 na=False) & (~gpu_str.str.contains(r'780m|680m|arc', na=False))
        df.loc[is_integrated_gpu & ~dedicated_gpu, 'Score'] *= 0.5
        df.loc[(ram_numeric <= 4.0), 'Score'] *= 0.4
        df.loc[(ram_numeric < 8.0) & (ram_numeric > 4.0), 'Score'] *= 0.6

        df.loc[dedicated_gpu, 'Score'] += 8.0
        df.loc[(ram_numeric >= 16.0), 'Score'] += 10.0
        df.loc[(ram_numeric >= 32.0), 'Score'] += 5.0
        df.loc[cpu_str.str.contains(r'h\b|hx\b|hs\b|m[1234]\s*(?:pro|max)', na=False), 'Score'] += 10.0

    if intents['study']:
        if intents['gaming']:
            high_ram = ram_numeric >= 16.0
            modern_cpu = cpu_str.str.contains(
                r'i[3579]-1[234]\d{3}|ultra|ryzen\s*[3579]\s*[789]\d{3}|r[3579]-[789]\d{3}', na=False)
            very_portable = dedicated_gpu & (weight_numeric > 0.5) & (weight_numeric <= 2.2)
            portable = dedicated_gpu & (weight_numeric > 0.5) & (weight_numeric <= 2.5)
            heavy = dedicated_gpu & (weight_numeric > 2.5)

            df.loc[very_portable, 'Score'] += 20.0
            df.loc[portable & ~very_portable, 'Score'] += 15.0
            df.loc[heavy, 'Score'] += 10.0
            df.loc[dedicated_gpu & modern_cpu & high_ram, 'Score'] += 5.0
            df.loc[~dedicated_gpu, 'Score'] *= 0.6
        else:
            good_specs = (ram_numeric >= 8.0)
            df.loc[(weight_numeric > 0.5) & (weight_numeric <= 1.8) & good_specs, 'Score'] += 5.0
            df.loc[(ram_numeric >= 16.0), 'Score'] += 5.0
            df.loc[(price_numeric > 100) & (price_numeric <= 800) & good_specs, 'Score'] += 5.0

    if intents['touchscreen']:
        if 'Touchscreen' in df.columns:
            ts_col = safe_bool(df['Touchscreen'])
            is2in1_col = safe_bool(df.get('Is2in1', pd.Series(False, index=df.index)))
            df.loc[ts_col | is2in1_col, 'Score'] += 20.0
            df.loc[~(ts_col | is2in1_col), 'Score'] = 0.0  # Absolute zero tolerance for non-touch

    # Gen Penalties
    df.loc[cpu_str.str.contains(r'i[3579]-[2345]\d{3}|i[3579]-\d{3}\b', na=False), 'Score'] *= 0.80
    df.loc[cpu_str.str.contains(r'i[3579]-[67]\d{3}', na=False), 'Score'] *= 0.85
    df.loc[cpu_str.str.contains(r'i[3579]-[89]\d{3}', na=False), 'Score'] *= 0.90
    df.loc[cpu_str.str.contains(r'ryzen-[3579]-[123]\d{3}|r[3579]-[123]\d{3}|ryzen\s*[3579]\s*[123]\d{3}',
                                na=False), 'Score'] *= 0.90

    df.loc[gpu_str.str.contains(r'gtx-9|gtx-8|gtx-7|gtx-6|geforce-9|geforce-8|geforce-7', na=False), 'Score'] *= 0.80
    df.loc[gpu_str.str.contains(r'gtx-10', na=False), 'Score'] *= 0.85
    df.loc[gpu_str.str.contains(r'gtx-16', na=False), 'Score'] *= 0.90
    df.loc[gpu_str.str.contains(r'rtx-20', na=False), 'Score'] *= 0.95

    # Modern Boosts
    df.loc[cpu_str.str.contains(r'i[3579]-1[234]\d{3}|ultra', na=False), 'Score'] += 5.0
    df.loc[cpu_str.str.contains(r'ryzen\s*[3579]\s*[789]\d{3}|r[3579]-[789]\d{3}', na=False), 'Score'] += 5.0
    df.loc[cpu_str.str.contains(r'm2|m3|m4', na=False) & df['Brand'].astype(str).str.contains('Apple', case=False,
                                                                                              na=False), 'Score'] += 5.0
    df.loc[gpu_str.str.contains(r'rtx-40|rtx 40', na=False), 'Score'] += 8.0

    preferred_brands = extract_preferred_brands(query_lower)
    if preferred_brands:
        brand_col = df['Brand'].astype(str).str.lower()
        for b in preferred_brands:
            df.loc[brand_col.str.contains(b, na=False), 'Score'] += 15.0

    return df


def build_match_explanations(row, intents, query_lower):
    reasons = []
    tradeoffs = []

    def add_reason(text):
        if text not in reasons and len(reasons) < 4:
            reasons.append(text)

    def add_tradeoff(text):
        if text not in tradeoffs and len(tradeoffs) < 2:
            tradeoffs.append(text)

    ram = pd.to_numeric(pd.Series([row.get('RAM', 0)]), errors='coerce').fillna(0).iloc[0]
    price = pd.to_numeric(pd.Series([row.get('Price', 0)]), errors='coerce').fillna(0).iloc[0]
    weight = pd.to_numeric(pd.Series([row.get('ItemWeightKg', 0)]), errors='coerce').fillna(0).iloc[0]
    screen = pd.to_numeric(pd.Series([row.get('ScreenSize', 0)]), errors='coerce').fillna(0).iloc[0]
    cpu = str(row.get('CPU', '')).lower()
    gpu = str(row.get('GPU', '')).lower()
    os_value = str(row.get('OS', '')).lower()
    brand = str(row.get('Brand', '')).strip()
    dedicated = bool(row.get('DedicatedGPU', False))
    touchscreen = bool(row.get('Touchscreen', False))
    convertible = bool(row.get('Convertible', False))

    budget_match = re.search(
        r'\b(?:under|less than|max|massimo|sotto|sotto i|budget|budget di|menos de|máximo|presupuesto|presupuesto de|moins de|maximum|budget de|sous|unter|weniger als|maximal|budget von)\s*(?:€|\$)?\s*(\d+)\b',
        query_lower
    )
    if budget_match and price > 0:
        max_price = float(budget_match.group(1))
        if price <= max_price:
            add_reason(f"Within your stated budget (€{int(price)} / €{int(max_price)})")

    if intents.get('gaming'):
        if dedicated:
            add_reason("Dedicated GPU for gaming workloads")
        else:
            add_tradeoff("Integrated graphics can limit gaming performance")
        if ram >= 16:
            add_reason("16GB+ RAM for smoother games and multitasking")

    if intents.get('workstation') or intents.get('creative') or intents.get('power'):
        if ram >= 16:
            add_reason("Enough RAM for heavier creative or development work")
        else:
            add_tradeoff("RAM may feel tight for heavy multitasking")
        if dedicated:
            add_reason("Dedicated graphics help with rendering and GPU tasks")
        elif intents.get('power') or intents.get('creative'):
            add_tradeoff("No dedicated GPU for demanding visual workloads")
        if re.search(r'i7|i9|r7|r9|ultra|m[1234]', cpu):
            add_reason("Performance-class processor")

    if intents.get('study') or intents.get('office') or intents.get('everyday'):
        if ram >= 8:
            add_reason("Good baseline RAM for daily productivity")
        if price > 0 and price <= 900:
            add_reason("Reasonable price for school or office use")

    if intents.get('portability') or intents.get('battery'):
        if 0 < weight <= 1.5:
            add_reason("Light enough to carry often")
        elif weight > 1.8:
            add_tradeoff("Heavier than ideal for daily travel")
        if screen and screen <= 14.5:
            add_reason("Compact screen size for portability")
        if re.search(r'm1|m2|m3|m4|snapdragon|u\b', cpu):
            add_reason("Efficient processor family for battery life")
        if re.search(r'hx\b|h\b|i9|ryzen\s*9|r9', cpu):
            add_tradeoff("High-power CPU may reduce battery life")

    if intents.get('touchscreen'):
        if touchscreen or convertible:
            add_reason("Matches the touchscreen or 2-in-1 request")
        else:
            add_tradeoff("Does not appear to be touchscreen")

    if brand and brand.lower() in query_lower:
        add_reason(f"Matches requested brand: {brand}")

    if 'windows' in query_lower and 'windows' in os_value:
        add_reason("Matches the requested Windows preference")
    elif re.search(r'\b(mac|macbook|macos)\b', query_lower) and ('mac' in os_value or brand.lower() == 'apple'):
        add_reason("Matches the requested Apple/macOS preference")

    if not reasons:
        score = float(row.get('Score', 0) or 0)
        if score >= 75:
            add_reason("Strong semantic match for your description")
        elif score >= 50:
            add_reason("Decent semantic match for your description")
        if ram >= 8:
            add_reason("Balanced baseline specs")
        if price > 0:
            add_reason("Available with a listed price")

    return pd.Series({
        'MatchReasons': reasons,
        'Tradeoffs': tradeoffs
    })


def translate_and_expand_multilingual(query_lower):
    expansions = []
    for eng_word, translations in MULTILINGUAL_MAP.items():
        if any(re.search(rf'\b{t}\b', query_lower) for t in translations):
            expansions.append(eng_word)
    return expansions


def is_negated(word, query_lower):
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        prefix = query_lower[max(0, start_idx - 60):start_idx]

        for neg in NEGATIONS:
            neg_match = re.search(neg, prefix)
            if neg_match:
                intermediate = prefix[neg_match.end():]
                # Adversative conjunctions break the negation.
                adversative = [r'\bbut\b', r'\bma\b', r'\bmais\b', r'\baber\b', r'\bperò\b', r'\bexcept\b',
                               r'\btranne\b']
                if any(re.search(conj, intermediate) for conj in adversative):
                    continue
                return True

        suffix = query_lower[start_idx + len(word): min(len(query_lower), start_idx + len(word) + 40)]
        trailing_negations = [r'\bvietat', r'\besclus', r'\bforbidden\b', r'\bnot allowed\b']
        for t_neg in trailing_negations:
            if re.search(t_neg, suffix):
                intermediate = suffix[:re.search(t_neg, suffix).start()]
                if any(re.search(conj, intermediate) for conj in adversative):
                    continue
                return True

    return False


def is_preferred(word, query_lower):
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        prefix = query_lower[max(0, start_idx - 25):start_idx]
        for pref in PREFERENCES:
            if re.search(pref, prefix):
                return True
    return False


def extract_preferred_brands(query_lower):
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


def apply_cocos_rigid_filters(df, category_name, base_dir):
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
                if float(val) >= 1.0:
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
                        col_vals = safe_bool(filtered_df[col_name])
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
        return df


def apply_cocos_rigid_filters_safe(df, category_name, base_dir):
    result = apply_cocos_rigid_filters(df, category_name, base_dir)
    if result.empty:
        return df
    return result


def extract_and_apply_text_filters(query_lower, df):
    filtered_df = df.copy()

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
                pass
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
        filtered_df = filtered_df[filtered_df['Brand'].astype(str).str.lower().str.contains(brand_regex, na=False)]
    if negative_brands:
        for b in negative_brands:
            filtered_df = filtered_df[~filtered_df['Brand'].astype(str).str.lower().str.contains(b, na=False)]

    for os_name, config in OS_PATTERNS.items():
        keywords = config["keywords"]
        db_filter = config["db_filter"]
        pattern = r'\b(' + '|'.join(re.escape(k) for k in keywords) + r')\b'
        if re.search(pattern, query_lower):
            negated = any(is_negated(k, query_lower) for k in keywords)
            if negated:
                filtered_df = filtered_df[~filtered_df['OS'].astype(str).str.lower().str.contains(db_filter, na=False)]
            else:
                filtered_df = filtered_df[filtered_df['OS'].astype(str).str.lower().str.contains(db_filter, na=False)]

    ram_match = re.search(
        r'\b(\d+)\s*(?:gb\s*ram|go\s*ram|ram|giga|go)\b|\b(?:ram|mémoire|memoria|arbeitsspeicher)\s*(\d+)\s*(?:gb|go)\b',
        query_lower)
    if not ram_match:
        generic_gb = re.findall(r'\b(\d+)\s*(?:gb|go)\b', query_lower)
        for g in generic_gb:
            val = int(g)
            if val in [4, 8, 12, 16, 24, 32, 64]:
                filtered_df = filtered_df[pd.to_numeric(filtered_df.get('RAM', 0), errors='coerce') == val]
                break
    else:
        val = int(ram_match.group(1) or ram_match.group(2))
        filtered_df = filtered_df[pd.to_numeric(filtered_df.get('RAM', 0), errors='coerce') == val]

    tb_match = re.search(r'\b(\d+)\s*(?:tb|to|tera)\b', query_lower)
    if tb_match:
        val = int(tb_match.group(1))
        filtered_df = filtered_df[filtered_df.get('Storage', pd.Series(dtype=str)).astype(str).str.lower().str.contains(
            rf'\b{val}\s*(?:tb|to)\b|\b{val}(?:tb|to)\b', na=False)]
    else:
        generic_gb = re.findall(r'\b(\d+)\s*(?:gb|go)\b', query_lower)
        for g in generic_gb:
            val = int(g)
            if val in [128, 256, 512]:
                filtered_df = filtered_df[
                    filtered_df.get('Storage', pd.Series(dtype=str)).astype(str).str.lower().str.contains(
                        rf'\b{val}\s*(?:gb|go)\b|\b{val}(?:gb|go)\b', na=False)]
                break

    screen_match = re.search(r'\b(\d+(?:\.\d+)?)\s*(?:inch|pollici|pouces|pulgadas|zoll|")', query_lower)
    if screen_match:
        val = float(screen_match.group(1))
        screen_numeric = pd.to_numeric(filtered_df.get('ScreenSize', 0), errors='coerce')
        filtered_df = filtered_df[(screen_numeric >= val - 0.5) & (screen_numeric <= val + 0.5)]

    for cpu_cfg in CPU_FAMILY_PATTERNS:
        if re.search(cpu_cfg["query_pattern"], query_lower):
            negated = any(is_negated(t, query_lower) for t in cpu_cfg["negation_triggers"])
            if negated:
                filtered_df = filtered_df[
                    ~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(
                        cpu_cfg["db_pattern"], na=False)]
            else:
                filtered_df = filtered_df[
                    filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(
                        cpu_cfg["db_pattern"], na=False)]
            break

    for col, pattern in FORM_FACTORS.items():
        if re.search(pattern, query_lower):
            if col in filtered_df.columns:
                filtered_df = filtered_df[safe_bool(filtered_df[col])]

    if re.search(
            r'\b(dedicated\s*gpu|scheda\s*video\s*dedicata|gpu\s*dedicata|dedicated\s*graphics|tarjeta\s*gráfica\s*dedicada|carte\s*graphique\s*dédiée|dedizierte\s*grafikkarte)\b',
            query_lower):
        if any(is_negated(t, query_lower) for t in ["gpu", "scheda", "tarjeta", "carte", "grafikkarte"]):
            filtered_df = filtered_df[
                ~safe_bool(filtered_df.get('DedicatedGPU', pd.Series(False, index=filtered_df.index)))]

    budget_match = re.search(
        r'\b(?:under|less than|max|massimo|sotto|sotto i|budget|budget di|menos de|máximo|presupuesto|presupuesto de|moins de|maximum|budget de|sous|unter|weniger als|maximal|budget von)\s*(?:€|\$)?\s*(\d+)\b',
        query_lower)
    if budget_match:
        max_price = float(budget_match.group(1))
        price_col = pd.to_numeric(filtered_df.get('Price', 0), errors='coerce').fillna(0)
        filtered_df = filtered_df[(price_col > 0) & (price_col <= max_price)]

    return filtered_df


def perform_semantic_search(query, client_filters, tags, df, embedding_model, laptop_embeddings):
    if df is None or df.empty:
        return pd.DataFrame()

    df = df.copy()
    query_lower = query.lower()

    # ==========================================================
    # 1. PRE-FILTERING PHASE (EXPLICIT UI CLIENT FILTERS)
    # ==========================================================

    # Create a temporary array index tracker to keep the NumPy embeddings matrix
    # perfectly synchronized with the filtered pandas DataFrame rows.
    df['__orig_position'] = np.arange(len(df))

    # Base price cleanup rule
    price_col = pd.to_numeric(df.get('Price', 0), errors='coerce').fillna(0)
    df = df[price_col >= 1.0]

    # YOUR EXACT BLOCK PLACED AT THE START:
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
            cpu_val_str = str(cpu_val).lower().strip().replace('ryzen', 'r') if str(cpu_val).lower().strip().startswith(
                'ryzen') else str(cpu_val).lower().strip()
            df = df[df['CPU'].astype(str).str.contains(cpu_val_str, case=False, na=False)]

        gpu_val = client_filters.get('graphics')
        if gpu_val:
            gpu_val_lower = str(gpu_val).lower().strip()
            gpu_filters = SCORING_HEURISTICS.get("gpu_filters", {})
            if gpu_val_lower in gpu_filters:
                df = df[
                    df['GPU'].astype(str).str.contains(gpu_filters[gpu_val_lower], case=False, na=False, regex=True)]
            else:
                df = df[df['GPU'].astype(str).str.contains(gpu_val, case=False, na=False)]

        store_val = client_filters.get('store')
        if store_val:
            df = df[df['Store'].astype(str).str.contains(store_val, case=False, na=False)]

    if df.empty:
        return pd.DataFrame()

    # Synchronize the NumPy embedding matrix to match the newly filtered DataFrame
    remaining_positions = df['__orig_position'].values
    laptop_embeddings = laptop_embeddings[remaining_positions]

    # Drop the temporary column so it doesn't pollute final outputs
    df.drop(columns=['__orig_position'], inplace=True)

    # ==========================================================
    # 2. SEMANTIC SEARCH & HEURISTIC WORKLOADS (Now much faster!)
    # ==========================================================
    local_tags = translate_and_expand_multilingual(query_lower)
    ui_tags = [normalize_ui_tag(tag) for tag in tags if isinstance(tag, str)]

    ui_tag_terms = []
    for tag in ui_tags:
        normalized_tag = tag.replace('&', ' ')
        ui_tag_terms.extend(normalized_tag.split())

    if local_tags:
        expanded_query = f"{query} {' '.join(local_tags)} {' '.join(ui_tag_terms)}"
    elif ui_tag_terms:
        expanded_query = f"{query} {' '.join(ui_tag_terms)}"
    else:
        expanded_query = query

    query_embedding = get_cached_query_embedding(expanded_query, embedding_model)

    dot_product = np.dot(laptop_embeddings, query_embedding)
    embeddings_norm = np.linalg.norm(laptop_embeddings, axis=1)
    query_norm = np.linalg.norm(query_embedding)
    similarities = dot_product / (embeddings_norm * query_norm + 1e-8)

    df = df.copy()
    clipped = np.clip(similarities, 0.10, 0.65)
    normalized = (clipped - 0.10) / 0.55
    df['Score'] = (30.0 + normalized * 60.0).round(2)

    price_col = pd.to_numeric(df.get('Price', 0), errors='coerce').fillna(0)
    df = df[price_col >= 1.0]

    query_lower = query.lower()

    extracted_df = extract_and_apply_text_filters(query_lower, df)
    if not extracted_df.empty:
        df = extracted_df

    # Guardrails for multi-negations and strict boundaries
    for os_name, config in OS_PATTERNS.items():
        pattern = r'\b(' + '|'.join(re.escape(k) for k in config["keywords"]) + r')\b'
        if re.search(pattern, query_lower):
            if any(is_negated(k, query_lower) for k in config["keywords"]):
                df = df[~df['OS'].astype(str).str.lower().str.contains(config["db_filter"], na=False)]

    query_for_brands = query_lower
    for typo, correct in BRAND_MISSPELLINGS.items():
        query_for_brands = re.sub(rf'\b{typo}\b', correct, query_for_brands)

    for b in BRANDS:
        if re.search(rf'\b{b}\b', query_for_brands) and is_negated(b, query_for_brands):
            df = df[~df['Brand'].astype(str).str.lower().str.contains(b, na=False)]

    if re.search(r'\b(macbook|mac)\b', query_for_brands):
        if is_negated('macbook', query_for_brands) or is_negated('mac', query_for_brands):
            df = df[~df['Brand'].astype(str).str.lower().str.contains('apple', na=False)]

    intents = apply_ui_tag_intents(detect_search_intents(query_lower), ui_tags)

    base_dir = os.path.dirname(os.path.abspath(__file__))
    sh = SCORING_HEURISTICS

    # ------------------------------------------------------------------
    # TAG → COCOS dispatch
    # Each UI tag maps to exactly one cocos classifier name so that rigid
    # property filtering is consistent with LaptopClassifier.classify_single.
    #
    #  UI Tag              Intent key      Cocos name
    #  ──────────────────  ──────────────  ──────────────
    #  Gaming              gaming          Gaming
    #  Dev & CAD           workstation     Workstation  (or Creative as fallback)
    #  Design & Editing    creative        Creative
    #  Office & Business   office          Office
    #  Travel & Battery    portability     Travel
    #  Study               study           Education
    #  Media               media           Everyday
    #  Professional        professional    Professional
    #  Everyday            everyday        Everyday
    #  Battery             battery         Travel
    #  Budget Friendly     budget          Everyday (soft/safe)
    #  High Performance    power           Workstation (soft/safe)
    # ------------------------------------------------------------------

    # TAG: Gaming → cocos "Gaming"
    if intents['gaming']:
        df = apply_cocos_rigid_filters_safe(df, 'Gaming', base_dir)

    # TAG: Dev & CAD → cocos "Workstation" (explicit) or "Creative" (implicit dev)
    if intents['workstation']:
        cw = sh.get("creative_workstation", {})
        ws_keywords = cw.get(
            "explicit_workstation_keywords",
            ['workstation', 'work-station', 'calcolo pesante', 'cad', '3d', 'rendering',
             'compilazione', 'compile', 'blender', 'autocad', 'solidworks', 'maya', 'houdini']
        )
        explicit_workstation = any(k in query_lower for k in ws_keywords)
        if explicit_workstation:
            df = apply_cocos_rigid_filters_safe(df, 'Workstation', base_dir)
        else:
            # Coding / dev without heavy CAD → Creative cocos is the closest fit
            df = apply_cocos_rigid_filters_safe(df, 'Creative', base_dir)

    # TAG: Design & Editing → cocos "Creative"
    if intents['creative']:
        df = apply_cocos_rigid_filters_safe(df, 'Creative', base_dir)

    # Internal: study → cocos "Education"
    if intents['study']:
        df = apply_cocos_rigid_filters_safe(df, 'Education', base_dir)

    # TAG: Travel & Battery → cocos "Travel" + physical weight/screen guardrails
    if intents['portability']:
        df = apply_cocos_rigid_filters_safe(df, 'Travel', base_dir)
        port = sh.get("portability", {})
        screen_lim = port.get("travel_screen_limit", 14.5)
        weight_lim = port.get("travel_weight_limit", 1.5)
        weight_temp = pd.to_numeric(df.get('ItemWeightKg', 2.0), errors='coerce').fillna(2.0)
        screen_temp = pd.to_numeric(df.get('ScreenSize', 0.0), errors='coerce').fillna(0.0)

        strict = df[(screen_temp <= screen_lim) & (weight_temp <= weight_lim)]
        if not strict.empty:
            df = strict
        else:
            relaxed_weight = port.get("travel_weight_limit_relaxed", 1.8)
            relaxed = df[weight_temp <= relaxed_weight]
            if not relaxed.empty:
                df = relaxed

    # TAG: Office & Business → cocos "Office"
    if intents['office']:
        df = apply_cocos_rigid_filters_safe(df, 'Office', base_dir)

    # TAG: Media & Entertainment → cocos "Everyday"
    if intents['media']:
        df = apply_cocos_rigid_filters_safe(df, 'Everyday', base_dir)

    # Internal: professional → cocos "Professional"
    if intents['professional']:
        df = apply_cocos_rigid_filters_safe(df, 'Professional', base_dir)

    # Internal: everyday → cocos "Everyday"
    if intents['everyday']:
        df = apply_cocos_rigid_filters_safe(df, 'Everyday', base_dir)

    # TAG: Battery Life → cocos "Travel"
    if intents['battery'] and not intents['portability']:
        df = apply_cocos_rigid_filters_safe(df, 'Travel', base_dir)

    # TAG: Budget Friendly → cocos "Everyday" as a safe broad baseline, then scoring handles price.
    if intents['budget'] and not any([intents['gaming'], intents['workstation'], intents['creative'], intents['professional']]):
        df = apply_cocos_rigid_filters_safe(df, 'Everyday', base_dir)

    # TAG: High Performance → Workstation if the user did not already imply a stronger domain.
    if intents['power'] and not any([intents['gaming'], intents['workstation'], intents['creative'], intents['professional']]):
        df = apply_cocos_rigid_filters_safe(df, 'Workstation', base_dir)

    if intents['touchscreen'] and 'Touchscreen' in df.columns:
        ts_filtered = df[safe_bool(df['Touchscreen'])]
        if not ts_filtered.empty:
            df = ts_filtered

    cpu_str = df['CPU'].astype(str).str.lower() if 'CPU' in df.columns else pd.Series("", index=df.index)
    gpu_str = df['GPU'].astype(str).str.lower() if 'GPU' in df.columns else pd.Series("", index=df.index)
    os_str = df['OS'].astype(str).str.lower() if 'OS' in df.columns else pd.Series("", index=df.index)
    model_str = df['Model'].astype(str).str.lower() if 'Model' in df.columns else pd.Series("", index=df.index)
    storage_str = df['Storage'].astype(str).str.lower() if 'Storage' in df.columns else pd.Series("", index=df.index)

    current_year = pd.Timestamp.now().year
    ram_numeric = pd.to_numeric(df.get('RAM', 8.0), errors='coerce').fillna(8.0)
    weight_numeric = pd.to_numeric(df.get('ItemWeightKg', 2.0), errors='coerce').fillna(2.0)
    price_numeric = pd.to_numeric(df.get('Price', 1000.0), errors='coerce').fillna(1000.0)
    year_numeric = pd.to_numeric(df.get('Year', current_year), errors='coerce').fillna(current_year)
    dedicated_gpu = safe_bool(df.get('DedicatedGPU', pd.Series(['False'] * len(df), index=df.index)))

    is_chromebook = os_str.str.contains('chrome', na=False) | model_str.str.contains('chromebook', na=False)
    df = apply_data_quality_penalties(df, cpu_str, ram_numeric, storage_str, year_numeric, current_year, is_chromebook)

    df = apply_hybrid_scoring_heuristics(
        df, query_lower, cpu_str, gpu_str, ram_numeric, weight_numeric, price_numeric, dedicated_gpu,
        is_chromebook, intents
    )

    df['Score'] = df['Score'].clip(0.0, 100.0).round(2)


    # ---------------------------------------------------------
    # EXPLICIT BRAND INCLUSION (Fixing English_4: Mac Lock-In)
    # If the user directly requested a brand (not negated, not a soft preference),
    # we enforce that rule and kill non-matching brands unconditionally.
    # ---------------------------------------------------------
    req_brands = []
    for b in BRANDS:
        if re.search(rf'\b{b}\b', query_for_brands) and not is_negated(b, query_for_brands) and not is_preferred(b,
                                                                                                                 query_for_brands):
            req_brands.append(b)

    if re.search(r'\b(macbook|mac)\b', query_for_brands) and not is_negated('mac',
                                                                            query_for_brands) and not is_preferred(
            'mac', query_for_brands):
        if 'apple' not in req_brands:
            req_brands.append('apple')

    if req_brands:
        brand_regex = '|'.join(req_brands)
        brand_matches = df['Brand'].astype(str).str.lower().str.contains(brand_regex, na=False)
        df.loc[~brand_matches, 'Score'] = 0.0

    # ---------------------------------------------------------
    # FINAL SIMPLE PANDAS EXCLUSIONS FOR CHROMEBOOK AND APPLE
    # ---------------------------------------------------------
    if any(is_negated(w, query_for_brands) for w in ['apple', 'macbook', 'macbooks', 'mac', 'macos']):
        df = df[~df['Brand'].astype(str).str.lower().str.contains('apple', na=False)]
        if 'OS' in df.columns:
            df = df[~df['OS'].astype(str).str.lower().str.contains('mac', na=False)]

    if any(is_negated(w, query_for_brands) for w in ['chrome', 'chromebook', 'chromebooks', 'chromeos', 'chrome-os']):
        if 'OS' in df.columns:
            df = df[~df['OS'].astype(str).str.lower().str.contains('chrome', na=False)]
        if 'Model' in df.columns:
            df = df[~df['Model'].astype(str).str.lower().str.contains('chromebook', na=False)]
    # ---------------------------------------------------------

    if df.empty:
        df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'], inplace=True, errors='ignore')
        return df

    high_score_df = df[df['Score'] >= 50.0]
    if not high_score_df.empty:
        df = high_score_df
    else:
        df = df[df['Score'] >= 35.0]

    df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'], inplace=True, errors='ignore')

    df['Price_is_zero'] = (df['Price'] == 0.0).astype(int)
    df.sort_values(by=['Score', 'Price_is_zero', 'Price', 'Year'], ascending=[False, True, True, False], inplace=True)
    df.drop(columns=['Price_is_zero'], inplace=True, errors='ignore')

    explanations = df.apply(lambda row: build_match_explanations(row, intents, query_lower), axis=1)
    df = pd.concat([df, explanations], axis=1)

    return df.copy()
