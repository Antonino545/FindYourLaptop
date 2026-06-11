import numpy as np
import pandas as pd
import re

def perform_semantic_search(query, client_filters, df, embedding_model, laptop_embeddings):
    """
    Performs AI semantic search using SentenceTransformer embeddings, combined with
    heuristic rules matching search intent (e.g. gaming, creative, portability) to
    boost or penalize laptops based on their hardware capabilities.
    """
    if df is None or df.empty:
        return pd.DataFrame()

    # 1. Encode query and calculate cosine similarity
    query_embedding = embedding_model.encode(query, convert_to_numpy=True)
    
    # Safe cosine similarity calculation
    dot_product = np.dot(laptop_embeddings, query_embedding)
    embeddings_norm = np.linalg.norm(laptop_embeddings, axis=1)
    query_norm = np.linalg.norm(query_embedding)
    similarities = dot_product / (embeddings_norm * query_norm + 1e-8)

    # Assign base Score (0 to 100)
    df = df.copy()
    df['Score'] = (similarities * 100).round(2)

    # 2. Hybrid Intent Scoring Heuristics
    query_lower = query.lower()
    
    # Intent Detection: Gaming
    gaming_keywords = [
        'gaming', 'gamer', 'games', 'play', 'videogame', 'gioco', 'giocare', 'grafica pesante',
        'zocken', 'spiele', 'videospiel', 'spiel', 'spielen', 'schwere grafik',
        'juegos', 'jugar', 'videojuegos', 'juego', 'gráficos pesados',
        'jeux', 'jouer', 'jeux vidéo', 'graphismes lourds'
    ]
    is_gaming_query = any(k in query_lower for k in gaming_keywords)
    
    # Intent Detection: High-performance / Creative / Workstation
    creative_keywords = [
        'rendering', 'editing', 'photoshop', '3d', 'cad', 'design', 
        'creativo', 'creative', 'workstation', 'sviluppo', 'programming', 
        'programmare', 'sviluppare', 'sviluppatore',
        'bildbearbeitung', 'videobearbeitung', 'grafikdesign', 'programmieren', 'entwicklung', 'entwickler',
        'renderizado', 'diseño', 'edición', 'programación', 'programar', 'desarrollo', 'desarrollador',
        'rendu', 'montage', 'développement', 'développeur', 'créatif'
    ]
    is_creative_query = any(k in query_lower for k in creative_keywords)

    # Intent Detection: Portability
    portability_keywords = [
        'light', 'lightweight', 'portable', 'travel', 'thin', 'viaggio', 
        'leggero', 'portabile', 'sottile', 'portabilità', 'viaggiare',
        'leicht', 'tragbar', 'reise', 'dünn', 'unterwegs', 'portabel',
        'ligero', 'portátil', 'viaje', 'fino', 'delgado', 'portabilidad', 'viajar',
        'léger', 'voyage', 'fin', 'mince', 'voyager'
    ]
    is_portability_query = any(k in query_lower for k in portability_keywords)

    # Apply heuristics
    if is_gaming_query:
        gpu_str = df['GPU'].astype(str).str.lower()
        cpu_str = df['CPU'].astype(str).str.lower()
        
        # Dedicated GPU is a absolute must for gaming.
        # If the laptop lacks dedicated GPU, slash its score by 50%
        no_ded_gpu = (df['DedicatedGPU'] == False) | df['DedicatedGPU'].isna()
        df.loc[no_ded_gpu, 'Score'] = df.loc[no_ded_gpu, 'Score'] * 0.5
        
        # Low-end CPUs are completely unusable for gaming
        low_end_cpu_pattern = r'celeron|pentium|atom|athlon|a4|a6|a8|a10|a12'
        is_low_cpu = cpu_str.str.contains(low_end_cpu_pattern, na=False)
        df.loc[is_low_cpu, 'Score'] = df.loc[is_low_cpu, 'Score'] * 0.4
        
        # Low-end GPUs (Integrated, Celeron-class, low-end Intel Graphics)
        low_end_gpu_pattern = r'intel|uhd|iris|integrated|amd graphics|radeon graphics'
        # Do not penalize high-end modern integrated APUs like Radeon 780M or 680M which can run lightweight games
        is_low_gpu = gpu_str.str.contains(low_end_gpu_pattern, na=False) & (~gpu_str.str.contains(r'780m|680m', na=False))
        df.loc[is_low_gpu & no_ded_gpu, 'Score'] = df.loc[is_low_gpu & no_ded_gpu, 'Score'] * 0.5

    if is_creative_query:
        cpu_str = df['CPU'].astype(str).str.lower()
        # Creative tasks require robust CPUs
        low_end_cpu_pattern = r'celeron|pentium|atom|a4|a6|a8'
        is_low_cpu = cpu_str.str.contains(low_end_cpu_pattern, na=False)
        df.loc[is_low_cpu, 'Score'] = df.loc[is_low_cpu, 'Score'] * 0.5
        
        # Insufficient RAM penalization (< 8GB)
        try:
            low_ram = df['RAM'].astype(float) < 8.0
            df.loc[low_ram, 'Score'] = df.loc[low_ram, 'Score'] * 0.7
        except Exception:
            pass

    if is_portability_query:
        # Boost lightweight laptops (under 1.5kg) by 15%
        is_light = (df['ItemWeightKg'] > 0.1) & (df['ItemWeightKg'] <= 1.5)
        df.loc[is_light, 'Score'] = df.loc[is_light, 'Score'] * 1.15
        
        # Penalize bulky laptops (over 2.3kg) by 25%
        is_heavy = df['ItemWeightKg'] > 2.3
        df.loc[is_heavy, 'Score'] = df.loc[is_heavy, 'Score'] * 0.75

    # Clip values to 0-100 range
    df['Score'] = df['Score'].clip(0.0, 100.0).round(2)

    # 3. Apply Budget and Advanced Filters on the backend
    if client_filters:
        # Budget Filter
        budget = client_filters.get('budget')
        if budget:
            min_price = float(budget.get('min', 0))
            max_price = float(budget.get('max', 100000))
            df = df[(df['Price'] >= min_price) & (df['Price'] <= max_price)]

        # OS Filter
        os_val = client_filters.get('os')
        if os_val:
            df = df[df['OS'].str.contains(os_val, case=False, na=False)]

        # RAM Filter
        ram_val = client_filters.get('ram')
        if ram_val:
            try:
                df = df[df['RAM'].astype(float) == float(ram_val)]
            except Exception:
                pass

        # Storage Filter
        storage_val = client_filters.get('storage')
        if storage_val:
            df = df[df['Storage'].astype(str).str.contains(storage_val, case=False, na=False)]

        # Processor (CPU) Filter
        cpu_val = client_filters.get('processor')
        if cpu_val:
            df = df[df['CPU'].str.contains(cpu_val, case=False, na=False)]

        # Graphics (GPU) Filter
        gpu_val = client_filters.get('graphics')
        if gpu_val:
            df = df[df['GPU'].str.contains(gpu_val, case=False, na=False)]

    if df.empty:
        return pd.DataFrame()

    # 4. Clean up, format columns, and sort
    df.drop(columns=['Length', 'Width', 'Height', 'ItemWeight', 'MultiCategories'], inplace=True, errors='ignore')
    
    # Sort: Score (desc), Price non-zero first, Price (asc), Year (desc)
    df['Price_is_zero'] = (df['Price'] == 0.0).astype(int)
    df.sort_values(
        by=['Score', 'Price_is_zero', 'Price', 'Year'],
        ascending=[False, True, True, False],
        inplace=True
    )
    df.drop(columns=['Price_is_zero'], inplace=True, errors='ignore')

    return df.head(100).copy()
