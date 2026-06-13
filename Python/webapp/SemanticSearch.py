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
    json_path = os.path.join(base_dir, "multilingual_keywords.json")
    if os.path.exists(json_path):
        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"DEBUG: Failed to load multilingual_keywords.json: {e}")
            
    # Fallback to local hardcoded map if file is missing/unreadable
    return {
        # Light / Portable
        'lightweight': [
            'leggero', 'leggerissimo', 'sottile', 'portabilità', 'viaggiare', 'viaggio',
            'ligero', 'delgado', 'portabilidad', 'viajar', 'viaje',
            'léger', 'mince', 'portabilité', 'voyager', 'voyage',
            'leicht', 'dünn', 'tragbar', 'reisen', 'reise'
        ],
        # Cheap / Budget
        'cheap': [
            'economico', 'economici', 'risparmio', 'sconto', 'prezzo basso',
            'barato', 'económico', 'ahorro', 'descuento', 'precio bajo',
            'pas cher', 'bon marché', 'remise', 'prix bas', 'économique',
            'günstig', 'billig', 'preiswert', 'sparen', 'niedriger preis'
        ],
        # Powerful / Fast
        'powerful': [
            'potente', 'veloce', 'scheggia', 'prestazioni', 'velocità', 'potenza',
            'rápido', 'rendimiento', 'velocidad', 'potencia',
            'puissant', 'rapide', 'performance', 'vitesse', 'puissance',
            'leistungsstark', 'schnell', 'leistung', 'geschwindigkeit', 'power'
        ],
        # Battery / Long life
        'battery': [
            'autonomia', 'batteria', 'dura tanto',
            'autonomía', 'batería', 'larga durata', 'lunga durata',
            'longue durée', 'autonomie', 'durée',
            'akkulaufzeit', 'langlebig'
        ],
        # Silent / Fanless
        'fanless': [
            'silenzioso', 'senza ventole',
            'silencioso', 'sin ventilador',
            'silencieux', 'sans ventilateur',
            'leise', 'lüfterlos'
        ],
        # Office / Work
        'office': [
            'ufficio', 'lavoro', 'aziendale', 'smart working',
            'oficina', 'trabajo', 'empresarial', 'teletrabajo',
            'bureau', 'travail', 'entreprise', 'télétravail',
            'büro', 'arbeit', 'geschäftlich', 'homeoffice'
        ],
        # Dedicated GPU
        'dedicated gpu': [
            'scheda video dedicata', 'scheda grafica dedicata', 'gpu dedicata', 'gpu rtx', 'gpu nvidia', 'grafica dedicata',
            'tarjeta gráfica dedicada', 'tarjeta de video dedicada', 'gpu dedicata',
            'carte graphique dédiée', 'gpu dédié',
            'dedizierte grafikkarte', 'dedizierte gpu'
        ],
        # GPU / Graphics
        'gpu': [
            'scheda video', 'scheda grafica',
            'tarjeta gráfica', 'tarjeta de video',
            'carte graphique',
            'grafikkarte'
        ],
        # Storage / SSD
        'ssd': [
            'disco rigido', 'disco fisso', 'archiviazione', 'spazio archiviazione', 'unità ssd', 'memoria interna',
            'disco duro', 'almacenamiento', 'espacio almacenamiento', 'unidad ssd',
            'disque dur', 'stockage', 'espace stockage', 'disque ssd',
            'festplatte', 'speicherplatz', 'ssd-laufwerk'
        ],
        # Touchscreen
        'touchscreen': [
            'schermo tattile', 'schermo touch',
            'pantalla táctil', 'pantalla touch',
            'écran tactile',
            'touchscreen-bildschirm', 'berührungsbildschirm'
        ],
        # Convertible / 2-in-1
        'convertible': [
            'pieghevole', 'girevole',
            'giratorio',
            'pliable',
            'faltbar'
        ],
        # CPU / Processor
        'cpu': [
            'processore',
            'procesador',
            'processeur',
            'prozessor'
        ],
        # RAM / Memory
        'ram': [
            'memoria ram', 'giga ram',
            'arbeitsspeicher'
        ],
        # Gaming
        'gaming': [
            'giocare', 'giochi', 'videogiochi', 'ludico', 'videogioco', 'gioco',
            'jugar', 'juegos', 'videojuegos', 'videojuego', 'juego',
            'jouer', 'jeux', 'jeux vidéo', 'jeu',
            'spielen', 'spiele', 'videospiele', 'spiel'
        ],
        # Creative
        'creative': [
            'montaggio video', 'fotoritocco', 'editing video', 'disegnare', 'modellazione', 'progettazione',
            'edición de video', 'edición de fotos', 'diseño gráfico', 'modelado', 'diseñar',
            'montage vidéo', 'retouche photo', 'conception graphique', 'modélisation', 'dessiner',
            'videobearbeitung', 'fotobearbeitung', 'grafikdesign', 'modellierung', 'zeichnen'
        ],
        # Student / University
        'student': [
            'università', 'studiare', 'studente', 'scuola', 'liceo', 'didattica', 'appunti',
            'universidad', 'estudiar', 'estudiante', 'escuela',
            'université', 'étudier', 'étudiant', 'école',
            'universität', 'studieren', 'student', 'schule'
        ]
    }

MULTILINGUAL_MAP = _load_multilingual_map()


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
            print(f"DEBUG: HF API returned status {response.status_code} (e.g. 404/429). Falling back to original query.")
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
                            filtered_df = filtered_df[~col_str.str.contains(clean_attr, case=False, na=False, regex=False)]
                        else:
                            filtered_df = filtered_df[col_str.str.contains(clean_attr, case=False, na=False, regex=False)]
                            
        return filtered_df
    except Exception as e:
        print(f"Error applying dynamic COCOS filters for {category_name}: {e}")
        return df

def is_negated(word, query_lower):
    """
    Checks if a word/regex matches a negation pattern in the query within a preceding 25-character window.
    Supports English, Italian, Spanish, French, and German.
    Ignores the negation if separated by positive conjunctions (e.g. "but", "ma", "mais").
    """
    negations = [
        r'\bno\b', r'\bnon\b', r'\bnot\b', r'\bwithout\b', r'\bexcept\b', r'\bexcluding\b',
        r'\bsenzer\b', r'\bsenza\b', r'\btranne\b', r'\bescluso\b', r'\besclusi\b',
        r'\bsin\b', r'\bexcepto\b', r'\bexcluyendo\b',
        r'\bsans\b', r'\bpas\b', r'\bexcepté\b',
        r'\bohne\b', r'\bnicht\b', r'\bausser\b', r'\bkein\b', r'\bkeine\b'
    ]
    
    conjunctions = [
        r'\bbut\b', r'\bma\b', r'\bmais\b', r'\bsino\b', r'\bpero\b', r'\bsondern\b', r'\baber\b',
        r'\blike\b', r'\bcome\b', r'\bcomo\b', r'\bcomme\b', r'\bwie\b', r'\binstead\b', r'\binvece\b',
        r'\bprefer', r'\bprefere\b', r'\bpreferisco\b', r'\bpreferirei\b', r'\bpreferibile\b', r'\bpreferibilmente\b',
        r'\bprefiero\b', r'\bpreferido\b', r'\bpreferible\b', r'\bpreferiblemente\b',
        r'\bpréfère\b', r'\bpréféré\b', r'\bpreferablement\b',
        r'\bbevorzuge\b', r'\bbevorzugt\b', r'\blieber\b', r'\bfavorit\b', r'\bfavourite\b', r'\bfavorite\b',
        r'\bpiace\b'
    ]
    
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        prefix = query_lower[max(0, start_idx - 25):start_idx]
        for neg in negations:
            neg_match = re.search(neg, prefix)
            if neg_match:
                # Check for positive conjunctions between negation and the word
                neg_end = neg_match.end()
                intermediate = prefix[neg_end:]
                if any(re.search(conj, intermediate) for conj in conjunctions):
                    continue
                return True
    return False

def is_preferred(word, query_lower):
    """
    Checks if a word/regex is associated with a soft preference in the query.
    Supports English, Italian, Spanish, French, and German.
    """
    preferences = [
        r'\bprefer', r'\bprefere\b', r'\bpreferisco\b', r'\bpreferirei\b', r'\bpreferibile\b', r'\bpreferibilmente\b',
        r'\bprefiero\b', r'\bpreferido\b', r'\bpreferible\b', r'\bpreferiblemente\b',
        r'\bpréfère\b', r'\bprefere\b', r'\bpréféré\b', r'\bpreferablement\b',
        r'\bbevorzuge\b', r'\bbevorzugt\b', r'\blieber\b', r'\bfavorit\b', r'\bfavourite\b', r'\bfavorite\b',
        r'\blike\s+most\b', r'\bpiace\s+di\s+più\b', r'\bpiù\s+piace\b'
    ]
    
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        prefix = query_lower[max(0, start_idx - 25):start_idx]
        for pref in preferences:
            if re.search(pref, prefix):
                return True
    return False

def extract_preferred_brands(query_lower):
    """
    Extracts brand names that the user expressed a soft preference for.
    """
    brands = ['hp', 'lenovo', 'dell', 'asus', 'acer', 'apple', 'msi', 'razer', 'samsung', 'lg', 'microsoft', 'huawei', 'honor', 'chuwi', 'teclast']
    preferred = []
    for b in brands:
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
    brands = ['hp', 'lenovo', 'dell', 'asus', 'acer', 'apple', 'msi', 'razer', 'samsung', 'lg', 'microsoft', 'huawei', 'honor', 'chuwi', 'teclast']
    
    brand_misspellings = {
        'lenvo': 'lenovo', 'lanovo': 'lenovo', 'lonovo': 'lenovo',
        'assus': 'asus', 'accer': 'acer',
        'aple': 'apple', 'appel': 'apple',
        'macbok': 'apple', 'mackbook': 'apple', 'mcbook': 'apple',
        'microsof': 'microsoft', 'microsft': 'microsoft',
        'samsun': 'samsung', 'sumsung': 'samsung',
        'huwei': 'huawei', 'hauwei': 'huawei',
        'razor': 'razer'
    }
    
    query_for_brands = query_lower
    for typo, correct in brand_misspellings.items():
        query_for_brands = re.sub(rf'\b{typo}\b', correct, query_for_brands)

    positive_brands = []
    negative_brands = []
    
    for b in brands:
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
    if re.search(r'\b(windows|win)\b', query_lower):
        if is_negated('windows', query_lower) or is_negated('win', query_lower):
            filtered_df = filtered_df[~filtered_df['OS'].astype(str).str.lower().str.contains('windows', na=False)]
        else:
            filtered_df = filtered_df[filtered_df['OS'].astype(str).str.lower().str.contains('windows', na=False)]
    if re.search(r'\b(mac|macos|apple)\b', query_lower):
        if is_negated('mac', query_lower) or is_negated('macos', query_lower) or is_negated('apple', query_lower):
            filtered_df = filtered_df[~filtered_df['OS'].astype(str).str.lower().str.contains('mac', na=False)]
        else:
            filtered_df = filtered_df[filtered_df['OS'].astype(str).str.lower().str.contains('mac', na=False)]
    if re.search(r'\b(chrome|chromebook)\b', query_lower):
        if is_negated('chrome', query_lower) or is_negated('chromebook', query_lower):
            filtered_df = filtered_df[~filtered_df['OS'].astype(str).str.lower().str.contains('chrome', na=False)]
        else:
            filtered_df = filtered_df[filtered_df['OS'].astype(str).str.lower().str.contains('chrome', na=False)]

    # 3. RAM
    ram_match = re.search(r'\b(\d+)\s*(?:gb\s*ram|go\s*ram|ram|giga|go)\b|\b(?:ram|mémoire|memoria|arbeitsspeicher)\s*(\d+)\s*(?:gb|go)\b', query_lower)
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

    # 4. Storage
    tb_match = re.search(r'\b(\d+)\s*(?:tb|to|tera)\b', query_lower)
    if tb_match:
        val = int(tb_match.group(1))
        filtered_df = filtered_df[filtered_df.get('Storage', pd.Series(dtype=str)).astype(str).str.lower().str.contains(rf'\b{val}\s*(?:tb|to)\b|\b{val}(?:tb|to)\b', na=False)]
    else:
        generic_gb = re.findall(r'\b(\d+)\s*(?:gb|go)\b', query_lower)
        for g in generic_gb:
            val = int(g)
            if val in [128, 256, 512]:
                filtered_df = filtered_df[filtered_df.get('Storage', pd.Series(dtype=str)).astype(str).str.lower().str.contains(rf'\b{val}\s*(?:gb|go)\b|\b{val}(?:gb|go)\b', na=False)]
                break

    # 5. Screen Size
    screen_match = re.search(r'\b(\d+(?:\.\d+)?)\s*(?:inch|pollici|pouces|pulgadas|zoll|")', query_lower)
    if screen_match:
        val = float(screen_match.group(1))
        screen_numeric = pd.to_numeric(filtered_df.get('ScreenSize', 0), errors='coerce')
        filtered_df = filtered_df[(screen_numeric >= val - 0.5) & (screen_numeric <= val + 0.5)]

    # 6. CPU Family
    if re.search(r'\b(i3)\b', query_lower):
        if is_negated('i3', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi3\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi3\b', na=False)]
    elif re.search(r'\b(i5)\b', query_lower):
        if is_negated('i5', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi5\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi5\b', na=False)]
    elif re.search(r'\b(i7)\b', query_lower):
        if is_negated('i7', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi7\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi7\b', na=False)]
    elif re.search(r'\b(i9)\b', query_lower):
        if is_negated('i9', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi9\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bi9\b', na=False)]
    elif re.search(r'\b(ryzen\s*3|r3)\b', query_lower):
        if is_negated('ryzen', query_lower) or is_negated('r3', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'ryzen\s*3|\br3\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'ryzen\s*3|\br3\b', na=False)]
    elif re.search(r'\b(ryzen\s*5|r5)\b', query_lower):
        if is_negated('ryzen', query_lower) or is_negated('r5', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'ryzen\s*5|\br5\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'ryzen\s*5|\br5\b', na=False)]
    elif re.search(r'\b(ryzen\s*7|r7)\b', query_lower):
        if is_negated('ryzen', query_lower) or is_negated('r7', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'ryzen\s*7|\br7\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'ryzen\s*7|\br7\b', na=False)]
    elif re.search(r'\b(m1)\b', query_lower):
        if is_negated('m1', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bm1\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bm1\b', na=False)]
    elif re.search(r'\b(m2)\b', query_lower):
        if is_negated('m2', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bm2\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bm2\b', na=False)]
    elif re.search(r'\b(m3)\b', query_lower):
        if is_negated('m3', query_lower):
            filtered_df = filtered_df[~filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bm3\b', na=False)]
        else:
            filtered_df = filtered_df[filtered_df.get('CPU', pd.Series(dtype=str)).astype(str).str.lower().str.contains(r'\bm3\b', na=False)]
    
    # 7. Form Factor
    if re.search(r'\b(touch|touchscreen|tattile|táctil|tactile|berührungsbildschirm)\b', query_lower):
        if 'Touchscreen' in filtered_df.columns:
            filtered_df = filtered_df[filtered_df['Touchscreen'].astype(bool) == True]
    if re.search(r'\b(convertible|2 in 1|2-in-1|convertibile|pieghevole|giratorio|pliable|faltbar)\b', query_lower):
        if 'Convertible' in filtered_df.columns:
            filtered_df = filtered_df[filtered_df['Convertible'].astype(bool) == True]

    # 7b. GPU Type / Dedicated GPU Negation
    if re.search(r'\b(dedicated\s*gpu|scheda\s*video\s*dedicata|gpu\s*dedicata|dedicated\s*graphics|tarjeta\s*gráfica\s*dedicada|carte\s*graphique\s*dédiée|dedizierte\s*grafikkarte)\b', query_lower):
        if is_negated('gpu', query_lower) or is_negated('scheda', query_lower) or is_negated('tarjeta', query_lower) or is_negated('carte', query_lower) or is_negated('grafikkarte', query_lower):
            filtered_df = filtered_df[filtered_df['DedicatedGPU'].astype(bool) == False]

    # 8. Max Budget Extraction
    budget_match = re.search(r'\b(?:under|less than|max|massimo|sotto|sotto i|budget|budget di|menos de|máximo|presupuesto|presupuesto de|moins de|maximum|budget de|sous|unter|weniger als|maximal|budget von)\s*(?:€|\$)?\s*(\d+)\b', query_lower)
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

    # Define expanded keywords for intent detection (optimized for EN, IT, ES, FR, DE, including popular games/software)
    gaming_keywords = [
        'gaming', 'gamer', 'games', 'play', 'videogame', 'gioco', 'giocare', 'grafica pesante',
        'fortnite', 'minecraft', 'gta', 'fifa', 'cod', 'call of duty', 'cyberpunk', 'league of legends', 
        'lol', 'csgo', 'cs2', 'valorant', 'roblox', 'sims', 'warzone', 'hogwarts legacy', 'diablo',
        'ludico', 'giochi', 'console',
        'jugar', 'juego', 'juegos', 'videojuegos', 
        'jouer', 'jeu', 'jeux', 'jeux vidéo', 
        'spielen', 'spiel', 'spiele', 'videospiele'
    ]
    workstation_keywords = [
        'workstation', 'work-station', 'calcolo pesante', 'rendering 3d', 'cad', 'progettazione', 
        'autocad', 'revit', 'solidworks', 'catia', 'architettura', 'architect', 'modellazione 3d',
        'engineering', 'ingegneria', 'simulazione', 'ansys', 'matlab',
        'diseño', 'arquitectura', 'conception', 'architektur', 'zeichnung'
    ]
    creative_keywords = [
        'rendering', 'editing', 'photoshop', '3d', 'design', 'creativo', 'sviluppo', 'programming', 
        'programmare', 'sviluppare', 'blender', 'premiere', 'after effects', 'montaggio video', 
        'video editing', 'fotoritocco', 'illustrator', 'indesign', 'lightroom', 'vegas', 'davinci', 
        'fl studio', 'ableton', 'music production', 'audio editing', 'disegnare', 'tavoletta grafica',
        'creación', 'edición', 'créatif', 'montage', 'bearbeitung'
    ]
    study_keywords = [
        'study', 'studying', 'school', 'university', 'student', 'college', 'education', 'studiare',
        'scuola', 'università', 'studente', 'scolastico', 'compiti', 'liceo', 'dad', 'didattica', 
        'lezioni', 'appunti', 'slide', 'classroom',
        'estudiar', 'estudiante', 'escuela', 'universidad', 
        'école', 'université', 'étudier', 'étudiant', 
        'studieren', 'student', 'schule', 'schüler',
        'superiori', 'medie', 'elementari', 'secundaria', 'bachillerato', 'primaria',
        'lycée', 'collège', 'primaire', 'gymnasium', 'lycéen', 'collégien'
    ]
    portability_keywords = [
        'light', 'lightweight', 'portable', 'travel', 'thin', 'viaggio', 'leggero', 'sottile',
        'leggerissimo', 'portabilità', 'treno', 'aereo', 'zaino', 'ultrabook',
        'ligero', 'delgado', 'léger', 'mince', 'leicht', 'dünn'
    ]
    media_keywords = [
        'watch', 'watching', 'movie', 'netflix', 'streaming', 'youtube', 'video', 'guardare', 'film',
        'serie tv', 'multimedia', 'multimediale', 'schermo', 'display', 'cinema',
        'regarder', 'voir', 'sehen', 'cinema', 'streamen'
    ]
    budget_keywords = [
        'cheap', 'budget', 'affordable', 'value', 'low cost', 'economic', 'economico', 'risparmio',
        'sconto', 'prezzo basso', 'economici', 'offertissima',
        'barato', 'ahorro', 'bon marché', 'billig', 'preiswert', 'sparen'
    ]
    office_keywords = [
        'office', 'business', 'lavoro', 'ufficio', 'azienda', 'aziendale', 'smart working', 
        'excel', 'word', 'powerpoint', 'documenti', 'lavorare',
        'oficina', 'trabajo', 'bureau', 'travail', 'büro', 'arbeit'
    ]
    professional_keywords = [
        'professional', 'professionista', 'developer', 'programmatore', 'sviluppatore', 'codice',
        'coding', 'sysadmin', 'devops', 'vscode', 'visual studio', 'pycharm', 'intellij', 'docker', 'git',
        'desarrollador', 'programador', 'développeur', 'codeur', 'entwickler', 'programmierer'
    ]
    everyday_keywords = [
        'everyday', 'giornaliero', 'casa', 'standard', 'base', 'quotidiano', 'semplice', 'home',
        'casa', 'standard', 'standardmässig', 'maison', 'quoditien', 'täglich'
    ]
    battery_keywords = [
        'battery', 'batteria', 'long lasting', 'durata', 'autonomia', 'caricatore', 'autonomy',
        'batería', 'autonomía', 'batterie', 'autonomie', 'akku', 'akkulaufzeit'
    ]
    power_keywords = [
        'fast', 'powerful', 'veloce', 'potente', 'prestazioni', 'performance', 'velocità', 
        'potenza', 'reattivo', 'reattività', 'scheggia', 'speed',
        'rápido', 'puissant', 'rapide', 'schnell', 'leistung'
    ]

    # Detect user search intents
    is_gaming_query = any(k in query_lower for k in gaming_keywords)
    is_workstation_query = any(k in query_lower for k in workstation_keywords) or 'workstation' in query_lower
    is_creative_query = any(k in query_lower for k in creative_keywords) and not is_workstation_query
    is_study_query = any(k in query_lower for k in study_keywords)
    is_portability_query = any(k in query_lower for k in portability_keywords)
    is_media_query = any(k in query_lower for k in media_keywords)
    is_budget_query = any(k in query_lower for k in budget_keywords)
    is_office_query = any(k in query_lower for k in office_keywords)
    is_professional_query = any(k in query_lower for k in professional_keywords)
    is_everyday_query = any(k in query_lower for k in everyday_keywords)
    is_battery_query = any(k in query_lower for k in battery_keywords)
    is_power_query = any(k in query_lower for k in power_keywords)

    # ==========================================
    # Strict Category Filtering (Ontology COCOS Respect)
    # ==========================================
    # Dynamically apply rigid properties from COCOS files (no hardcoded specs)
    base_dir = os.path.dirname(os.path.abspath(__file__))
    if is_gaming_query:
        df = apply_cocos_rigid_filters(df, 'Gaming', base_dir)
    if is_workstation_query:
        # Only apply restrictive Workstation COCOS for explicit "workstation" keyword
        explicit_workstation = any(k in query_lower for k in ['workstation', 'work-station', 'calcolo pesante'])
        if explicit_workstation:
            df = apply_cocos_rigid_filters(df, 'Workstation', base_dir)
        else:
            # Software-triggered (autocad, revit, etc.) — use Creative filters which are less restrictive
            df = apply_cocos_rigid_filters(df, 'Creative', base_dir)
    if is_creative_query:
        df = apply_cocos_rigid_filters(df, 'Creative', base_dir)
    if is_study_query:
        df = apply_cocos_rigid_filters(df, 'Education', base_dir)
    if is_portability_query:
        df = apply_cocos_rigid_filters(df, 'Travel', base_dir)
        weight_temp = pd.to_numeric(df.get('ItemWeightKg', 2.0), errors='coerce').fillna(2.0)
        screen_temp = pd.to_numeric(df.get('ScreenSize', 0.0), errors='coerce').fillna(0.0)
        df = df[(screen_temp <= 14.5) & (weight_temp <= 1.5)]
    if is_office_query:
        df = apply_cocos_rigid_filters(df, 'Office', base_dir)
    if is_professional_query:
        df = apply_cocos_rigid_filters(df, 'Professional', base_dir)
    if is_everyday_query:
        df = apply_cocos_rigid_filters(df, 'Everyday', base_dir)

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

    # A. Penalize 15% for EVERY missing important specification
    unknown_count = pd.Series(0, index=df.index)
    for col in ['CPU', 'GPU', 'RAM', 'Storage']:
        if col in df.columns:
            col_str = df[col].astype(str).str.lower()
            is_unknown = col_str.isin(['unknown', 'nan', 'n/a', 'none', '']) | df[col].isna()
            unknown_count += is_unknown.astype(int)

    df['Score'] *= (0.85 ** unknown_count)

    # Reusable ChromeOS flag
    is_chromebook = os_str.str.contains('chrome', na=False) | model_str.str.contains('chromebook', na=False)

    # B. Percentage Malus for extremely small storage (16GB, 32GB, 64GB)
    is_tiny_storage = storage_str.str.contains(r'\b(?:16|32|64)\s*gb\b|\b(?:16|32|64)gb\b', na=False)
    df.loc[is_tiny_storage & ~is_chromebook, 'Score'] *= 0.75  # -25% penalty
    df.loc[is_tiny_storage & is_chromebook, 'Score'] *= 0.90  # -10% penalty

    # C. Percentage Malus for extremely low RAM (<= 4GB)
    is_low_ram = ram_numeric <= 4.0
    df.loc[is_low_ram & ~is_chromebook, 'Score'] *= 0.70  # -30% penalty
    df.loc[is_low_ram & is_chromebook, 'Score'] *= 0.90  # -10% penalty

    # D. Progressive Percentage Malus for Device Age
    device_age = current_year - year_numeric
    # 0% penalty for laptops <= 2 years old. -5% per year after. Capped at -25% (0.25).
    age_penalty_pct = np.clip((device_age - 2) * 0.05, 0.0, 0.25)
    df['Score'] *= (1.0 - age_penalty_pct)

    # ==========================================
    # 3. Hybrid Intent Scoring Heuristics
    # ==========================================

    # --- EXECUTE HEURISTIC ADJUSTMENTS ---
    if is_gaming_query:
        no_ded_gpu = ~dedicated_gpu
        df.loc[no_ded_gpu, 'Score'] *= 0.5
        df.loc[cpu_str.str.contains(r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12', na=False), 'Score'] *= 0.4

        is_low_gpu = gpu_str.str.contains(r'intel|uhd|iris|integrated|amd graphics|radeon graphics', na=False) & (
            ~gpu_str.str.contains(r'780m|680m', na=False))
        df.loc[is_low_gpu & no_ded_gpu, 'Score'] *= 0.5

    if is_creative_query or is_workstation_query:
        df.loc[cpu_str.str.contains(r'celeron|pentium|atom|a4|a6|a8', na=False), 'Score'] *= 0.5
        df.loc[ram_numeric < 8.0, 'Score'] *= 0.7
        # Boost good hardware for creative/workstation intent
        df.loc[dedicated_gpu, 'Score'] += 10.0
        df.loc[(ram_numeric >= 16.0), 'Score'] += 8.0
        df.loc[(ram_numeric >= 32.0), 'Score'] += 5.0
        df.loc[cpu_str.str.contains(r'i7|i9|r7|r9|m[1234]\s*(?:pro|max)|ultra', na=False), 'Score'] += 5.0

    if is_portability_query:
        df.loc[(weight_numeric > 0.1) & (weight_numeric <= 1.5), 'Score'] *= 1.15
        df.loc[weight_numeric > 2.3, 'Score'] *= 0.75

    if is_media_query:
        df.loc[is_chromebook, 'Score'] += 15.0
        df.loc[(price_numeric > 100) & (price_numeric <= 600) & ~is_chromebook, 'Score'] += 5.0
        df.loc[(weight_numeric > 2.4) & ~is_chromebook, 'Score'] *= 0.90  # Changed to percentage penalty

    if is_budget_query:
        df.loc[(price_numeric > 0) & (price_numeric <= 550) & (ram_numeric >= 8.0), 'Score'] += 12.0
        df.loc[(price_numeric > 1200) & (price_numeric > 0), 'Score'] *= 0.5
        df.loc[price_numeric == 0, 'Score'] *= 0.8  # Penalize laptops with unknown price

    if is_battery_query:
        # Boost highly efficient CPUs
        df.loc[cpu_str.str.contains(r'm1|m2|m3|m4|snapdragon|arm', na=False), 'Score'] += 15.0
        df.loc[cpu_str.str.contains(r'u\b', na=False) & ~cpu_str.str.contains(r'h\b', na=False), 'Score'] += 10.0
        df.loc[cpu_str.str.contains(r'h\b|hx\b', na=False), 'Score'] *= 0.85 # Penalize power hungry CPUs
        
    if is_power_query:
        # --- Strong penalties for low-end hardware ---
        # Crush low-end CPUs (Celeron, Pentium, Atom, etc.) — these are the opposite of "high performance"
        df.loc[cpu_str.str.contains(r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12|mediatek|intel-core-2-duo', na=False), 'Score'] *= 0.3
        # Penalize integrated GPUs when user wants power
        is_integrated_gpu = gpu_str.str.contains(r'intel|uhd|iris|integrated|amd graphics|radeon graphics', na=False) & (
            ~gpu_str.str.contains(r'780m|680m|arc', na=False))
        df.loc[is_integrated_gpu & ~dedicated_gpu, 'Score'] *= 0.5
        # Aggressively penalize very low RAM
        df.loc[(ram_numeric <= 4.0), 'Score'] *= 0.4
        df.loc[(ram_numeric < 8.0) & (ram_numeric > 4.0), 'Score'] *= 0.6

        # --- Bonuses for high-end hardware ---
        df.loc[dedicated_gpu, 'Score'] += 8.0
        df.loc[(ram_numeric >= 16.0), 'Score'] += 10.0
        df.loc[(ram_numeric >= 32.0), 'Score'] += 5.0
        df.loc[cpu_str.str.contains(r'h\b|hx\b|hs\b|m[1234]\s*(?:pro|max)', na=False), 'Score'] += 10.0

    if is_study_query:
        if is_gaming_query:
            high_ram = ram_numeric >= 16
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
            good_specs = (ram_numeric >= 8)
            df.loc[(weight_numeric > 0.5) & (weight_numeric <= 1.8) & good_specs, 'Score'] += 5.0
            df.loc[(ram_numeric >= 16), 'Score'] += 5.0
            df.loc[(price_numeric > 100) & (price_numeric <= 800) & (ram_numeric >= 8), 'Score'] += 5.0

    # --- GENERAL HARDWARE GENERATION PENALTIES (Now Percentages) / BOOSTS ---
    df.loc[cpu_str.str.contains(r'i[3579]-[2345]\d{3}|i[3579]-\d{3}\b', na=False), 'Score'] *= 0.80  # -20%
    df.loc[cpu_str.str.contains(r'i[3579]-[67]\d{3}', na=False), 'Score'] *= 0.85  # -15%
    df.loc[cpu_str.str.contains(r'i[3579]-[89]\d{3}', na=False), 'Score'] *= 0.90  # -10%
    df.loc[cpu_str.str.contains(r'ryzen-[3579]-[123]\d{3}|r[3579]-[123]\d{3}|ryzen\s*[3579]\s*[123]\d{3}',
                                na=False), 'Score'] *= 0.90  # -10%

    df.loc[gpu_str.str.contains('gtx-9|gtx-8|gtx-7|gtx-6|geforce-9|geforce-8|geforce-7',
                                na=False), 'Score'] *= 0.80  # -20%
    df.loc[gpu_str.str.contains('gtx-10', na=False), 'Score'] *= 0.85  # -15%
    df.loc[gpu_str.str.contains('gtx-16', na=False), 'Score'] *= 0.90  # -10%
    df.loc[gpu_str.str.contains('rtx-20', na=False), 'Score'] *= 0.95  # -5%

    # Modern Boosts (Kept as flat additions to reward them)
    df.loc[cpu_str.str.contains(r'i[3579]-1[234]\d{3}|ultra', na=False), 'Score'] += 5.0
    df.loc[cpu_str.str.contains(r'ryzen\s*[3579]\s*[789]\d{3}|r[3579]-[789]\d{3}', na=False), 'Score'] += 5.0
    df.loc[cpu_str.str.contains(r'm2|m3|m4', na=False) & df['Brand'].astype(str).str.contains('Apple', case=False,
                                                                                              na=False), 'Score'] += 5.0
    df.loc[gpu_str.str.contains('rtx-40|rtx 40', na=False), 'Score'] += 8.0

    # Apply soft brand preference boost
    preferred_brands = extract_preferred_brands(query_lower)
    if preferred_brands:
        brand_col = df['Brand'].astype(str).str.lower()
        for b in preferred_brands:
            df.loc[brand_col.str.contains(b, na=False), 'Score'] += 15.0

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
            if gpu_val_lower == 'nvidia':
                df = df[df['GPU'].astype(str).str.contains(r'nvidia|rtx|gtx|geforce|quadro', case=False, na=False, regex=True)]
            elif gpu_val_lower == 'amd':
                df = df[df['GPU'].astype(str).str.contains(r'amd|radeon|rx', case=False, na=False, regex=True)]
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