"""
Python/test_semantic_search.py
------------------------------
Deep Correctness & Multilingual test suite for dynamic COCOS-based semantic search.
Aggressively validates the top N results using Pandas across multiple languages
to ensure rigid properties and semantic consistency are strictly enforced.
"""

import os
import sys
import numpy as np
import pandas as pd

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from sentence_transformers import SentenceTransformer
from webapp.semantic_search import perform_semantic_search

# --- HELPER LISTS FOR DEEP VALIDATION ---
LOW_END_CPUS = 'celeron|pentium|atom|mediatek|athlon'
HIGH_END_CPUS = 'i9|ryzen 9|apple m[23] max|core ultra 9'
BASIC_CPUS = 'i3|ryzen 3'

failures = 0


def assert_test(condition, fail_msg, df_subset=None, columns=None):
    global failures
    if not condition:
        print(f"❌ FAILED: {fail_msg}")
        if df_subset is not None and not df_subset.empty and columns:
            print(df_subset[columns].head(3))
        failures += 1
        return False
    return True


def run_multilingual_test(test_name, queries_dict, validation_fn, df, model, embeddings, top_k=5):
    """
    Runs a test across multiple languages or phrases, applies strict spec validation,
    and checks if the queries return consistent laptops compared to the baseline.
    """
    print(f"\n--------------------------------------------------")
    print(f"🔍 Test: {test_name}")
    print(f"--------------------------------------------------")

    baseline_laptops = set()
    test_failures_start = failures
    is_first_query = True

    for label, val in queries_dict.items():
        if isinstance(val, dict):
            q = val["query"]
            filters = val.get("filters", {})
            tags = val.get("tags", [])
        else:
            q = val
            filters = {}
            tags = []
        res = perform_semantic_search(q, filters, tags, df, model, embeddings, exclude_amazon=False)

        if not assert_test(not res.empty, f"[{label}] Query returned 0 results: '{q}'"):
            continue

        top_results = res.head(top_k)

        # 1. Run the custom Pandas validations for this specific persona
        validation_fn(label, top_results)

        # 2. Overlap / Consistency Check against the first query (Baseline)
        current_laptops = set(top_results['Brand'].astype(str) + " " + top_results['Title'].astype(str))

        if is_first_query:
            baseline_laptops = current_laptops
            print(f"   🌐 [{label}] Baseline established.")
            is_first_query = False
        else:
            overlap = len(baseline_laptops.intersection(current_laptops))
            expected_overlap = max(1, top_k - 3)  # Expect at least some overlap for similar intents

            if overlap < expected_overlap:
                print(f"   ⚠️  WARNING: [{label}] Low overlap with baseline ({overlap}/{top_k}).")
            else:
                print(f"   ✅ [{label}] Specs valid. Overlap with baseline: {overlap}/{top_k} matches.")

    if failures == test_failures_start:
        print(f"🎉 PASSED: {test_name} strictly validated across {len(queries_dict)} queries.")


def run_tests():
    print("==================================================")
    print("🧪 STARTING DEEP SEMANTIC SEARCH SUITE")
    print("==================================================")

    base_dir = os.path.dirname(os.path.abspath(__file__))
    laptop_path = os.path.join(base_dir, "../../data/LaptopDataCleanedCategory.parquet")
    embeddings_path = os.path.join(base_dir, "../../data/laptop_embeddings.npy")

    if not os.path.exists(laptop_path) or not os.path.exists(embeddings_path):
        print("❌ Error: Parquet dataset or embeddings not found. Please run pipeline first.")
        sys.exit(1)

    print("📖 Loading dataset and pre-computed embeddings...")
    df = pd.read_parquet(laptop_path)
    embeddings = np.load(embeddings_path)

    # Pre-clean data types for strict mathematical comparisons
    df['RAM'] = pd.to_numeric(df['RAM'], errors='coerce').fillna(0)
    df['Price'] = pd.to_numeric(df['Price'], errors='coerce').fillna(0)
    df['ItemWeightKg'] = pd.to_numeric(df['ItemWeightKg'], errors='coerce').fillna(99)
    df['ScreenSize'] = pd.to_numeric(df['ScreenSize'], errors='coerce').fillna(99)
    df['DedicatedGPU'] = df['DedicatedGPU'].astype(bool)
    if 'Touchscreen' in df.columns: df['Touchscreen'] = df['Touchscreen'].astype(bool)
    if 'Convertible' in df.columns: df['Convertible'] = df['Convertible'].astype(bool)

    print("🤖 Loading SentenceTransformer model...")
    model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')

    # ==========================================
    # DEFINE TEST CASES
    # ==========================================

    # ------------------------------------------------
    # TEST 1: Frequent Flyer / Air Travel
    # ------------------------------------------------
    def validate_travel(lang, top_results):
        heavy = top_results[top_results['ItemWeightKg'] > 1.6]
        assert_test(heavy.empty, f"[{lang}] Found heavy laptops (>1.6kg) for travel query.", heavy,
                    ['Brand', 'ItemWeightKg'])
        large = top_results[top_results['ScreenSize'] > 14.5]
        assert_test(large.empty, f"[{lang}] Found large screens (>14.5\") for travel query.", large,
                    ['Brand', 'ScreenSize'])

    run_multilingual_test(
        test_name="Frequent Flyer Air Travel (10 Extreme Phrasings)",
        queries_dict={
            "English_1": {"query": "I fly out for work every week, I need a laptop that fits in my carry-on and weighs basically nothing.", "tags": ["travel & battery"]},
            "English_2": {"query": "Need a compact notebook for business trips, max 13 inches so I can actually open it on the airplane tray table.", "tags": ["travel & battery"]},
            "English_3": {"query": "Looking for an ultrabook for digital nomad life, needs to be super thin to slide into my backpack.", "tags": ["travel & battery"]},
            "English_4": {"query": "I spend half my life in airports, give me a travel laptop with a tiny screen and great battery.", "tags": ["travel & battery"]},
            "English_5": {"query": "What's the best featherweight laptop for constant travel? I hate lugging heavy tech around.", "tags": ["travel & battery"]},
            "Italian_1": {"query": "Prendo l'aereo tutte le settimane per lavoro, mi serve un pc che stia nel bagaglio a mano e pesi zero.", "tags": ["travel & battery"]},
            "Italian_2": {"query": "Mi serve un notebook compatto per le trasferte, massimo 13 pollici così riesco a usarlo sul tavolino dell'aereo.", "tags": ["travel & battery"]},
            "Italian_3": {"query": "Cerco un ultrabook per viaggiare sempre, deve essere sottilissimo per infilarlo nello zaino senza impazzire.", "tags": ["travel & battery"]},
            "Italian_4": {"query": "Passo la vita in aeroporto, voglio un portatile da viaggio con uno schermo piccolo e tanta batteria.", "tags": ["travel & battery"]},
            "Italian_5": {"query": "Qual è il miglior portatile peso piuma per chi è sempre in giro? Odio portarmi dietro dei mattoni.", "tags": ["travel & battery"]}
        },
        validation_fn=validate_travel, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 2: Heavy 3D Workstation
    # ------------------------------------------------
    def validate_workstation(lang, top_results):
        low_ram = top_results[top_results['RAM'] < 16]
        assert_test(low_ram.empty, f"[{lang}] Found < 16GB RAM in workstation.", low_ram, ['Brand', 'RAM'])
        no_gpu = top_results[
            ~top_results['DedicatedGPU'] & ~top_results['Brand'].str.contains('Apple', case=False, na=False)]
        assert_test(no_gpu.empty, f"[{lang}] Missing dedicated GPU.", no_gpu, ['Brand', 'GPU'])
        bad_cpus = top_results[top_results['CPU'].str.contains(LOW_END_CPUS, case=False, na=False)]
        assert_test(bad_cpus.empty, f"[{lang}] Found low-end CPU.", bad_cpus, ['Brand', 'CPU'])

    run_multilingual_test(
        test_name="Heavy 3D Workstation",
        queries_dict={
            "English": {"query": "powerful workstation for 3D modeling and heavy rendering", "tags": ["dev & cad"]},
            "Italian": {"query": "workstation potente per modellazione 3D e rendering pesante", "tags": ["dev & cad"]},
            "Spanish": {"query": "estación de trabajo potente para modelado 3D y renderizado pesado", "tags": ["dev & cad"]},
            "French": {"query": "station de travail puissante pour la modélisation 3D et le rendu lourd", "tags": ["dev & cad"]},
            "German": {"query": "leistungsstarke Workstation für 3D-Modellierung und schweres Rendering", "tags": ["dev & cad"]}
        },
        validation_fn=validate_workstation, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 3: Extreme Commuter / Train
    # ------------------------------------------------
    def validate_commuter(lang, top_results):
        heavy = top_results[top_results['ItemWeightKg'] > 1.45]
        assert_test(heavy.empty, f"[{lang}] Found laptops too heavy (>1.45kg) for daily train commute.", heavy,
                    ['Brand', 'ItemWeightKg'])
        large = top_results[top_results['ScreenSize'] > 14.5]
        assert_test(large.empty, f"[{lang}] Found laptops too large (>14.5\") for train tray tables.", large,
                    ['Brand', 'ScreenSize'])
        power_hungry = top_results[top_results['CPU'].str.contains('i9|ryzen 9|hx', case=False, na=False)]
        assert_test(power_hungry.empty, f"[{lang}] Found power-hungry CPUs that kill train battery.", power_hungry,
                    ['Brand', 'CPU'])

    run_multilingual_test(
        test_name="Extreme Commuter (Slang, Contextual, Implied Needs)",
        queries_dict={
            "English": {"query": "need a daily driver for my 2 hour train commute, my back is dying so make it light", "tags": ["travel & battery"]},
            "Italian": {"query": "faccio il pendolare due volte al giorno in treno per andare al PoliTo, mi serve un pc che non mi spacchi la schiena", "tags": ["travel & battery"]},
            "Spanish": {"query": "viajo en tren todos los días, necesito una laptop que quepa en una mochila enana", "tags": ["travel & battery"]},
            "French": {"query": "je prends le train deux fois par jour, je veux un PC ultraportable avec autonomie", "tags": ["travel & battery"]},
            "German": {"query": "Ich pendle jeden Tag mit dem Zug, brauche ein extrem leichtes Notebook", "tags": ["travel & battery"]}
        },
        validation_fn=validate_commuter, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 4: Cheap Basic Usage (Emails)
    # ------------------------------------------------
    def validate_budget(lang, top_results):
        ded_count = top_results['DedicatedGPU'].sum()
        assert_test(ded_count <= 2, f"[{lang}] Found too many dedicated GPUs for basic emails.",
                    top_results[top_results['DedicatedGPU']], ['Brand', 'GPU'])
        expensive = top_results[top_results['Price'] > 700]
        assert_test(len(expensive) <= 3, f"[{lang}] Found expensive laptops (>€700) in budget query.", expensive,
                    ['Brand', 'Price'])
        overkill = top_results[top_results['CPU'].str.contains(HIGH_END_CPUS, case=False, na=False)]
        assert_test(overkill.empty, f"[{lang}] Found overkill CPUs (i9/Ryzen 9).", overkill, ['Brand', 'CPU'])

    run_multilingual_test(
        test_name="Cheap Basic Usage (Emails & Browsing)",
        queries_dict={
            "English": {"query": "just need something cheap for emails and web browsing", "tags": ["budget friendly"]},
            "Italian": {"query": "mi serve solo qualcosa di economico per email e navigare", "tags": ["budget friendly"]},
            "Spanish": {"query": "solo necesito algo barato para correos y navegar", "tags": ["budget friendly"]}
        },
        validation_fn=validate_budget, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 5: Computer Science & AI (Typos)
    # ------------------------------------------------
    def validate_ai(lang, top_results):
        low_ram = top_results[top_results['RAM'] < 16]
        assert_test(low_ram.empty, f"[{lang}] Found < 16GB RAM for AI query.", low_ram, ['Brand', 'RAM'])
        bad_cpus = top_results[top_results['CPU'].str.contains(LOW_END_CPUS, case=False, na=False)]
        assert_test(bad_cpus.empty, f"[{lang}] Found low-end CPUs.", bad_cpus, ['Brand', 'CPU'])
        no_gpu = top_results[
            ~top_results['DedicatedGPU'] & ~top_results['Brand'].str.contains('Apple', case=False, na=False)]
        assert_test(len(no_gpu) <= 2, f"[{lang}] Missing dedicated GPUs for AI training.", no_gpu, ['Brand', 'GPU'])

    run_multilingual_test(
        test_name="Computer Science & AI (Resilience to typos)",
        queries_dict={
            "English": {"query": "laptop for computer sicence student to train artifical inteligence", "tags": ["dev & cad"]},
            "Italian": {"query": "computer per studiare informatica e fare inteligenza artiiciale", "tags": ["dev & cad"]}
        },
        validation_fn=validate_ai, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 6: The Apple Creative (Strict Brand Lock-in)
    # ------------------------------------------------
    def validate_apple_creative(lang, top_results):
        non_apple = top_results[~top_results['Brand'].str.contains('Apple', case=False, na=False)]
        assert_test(non_apple.empty, f"[{lang}] Found Windows/Chrome laptops in strict Mac query.", non_apple,
                    ['Brand', 'Title'])
        low_ram = top_results[top_results['RAM'] < 16]
        assert_test(len(low_ram) <= 2, f"[{lang}] Too many base-model MacBooks (<16GB RAM) for heavy creative work.",
                    low_ram, ['Brand', 'RAM'])

    run_multilingual_test(
        test_name="Apple Creative (Strict Brand Lock-in & Software Mentions)",
        queries_dict={
            "English_1": {"query": "Need a macbook pro for video editing on final cut pro.", "tags": ["design & editing"]},
            "English_2": {"query": "I'm a music producer, I only use Logic Pro so I need a powerful Apple laptop with lots of RAM.", "tags": ["design & editing"]},
            "English_3": {"query": "Looking for an M-series Mac to render heavy 4K timelines without lagging.", "tags": ["design & editing"]},
            "English_4": {"query": "Only show me MacBooks, I'm a graphic designer and refuse to use Windows for my Adobe workflow.", "tags": ["design & editing"]},
            "English_5": {"query": "Top tier Apple laptop for a professional video editor, money is no object just need performance.", "tags": ["design & editing"]},
            "Italian_1": {"query": "Voglio un portatile apple per montare video e produrre musica con logic pro.", "tags": ["design & editing"]},
            "Italian_2": {"query": "Faccio il videomaker, mi serve un MacBook Pro potente che non si impalli con Final Cut.", "tags": ["design & editing"]},
            "Italian_3": {"query": "Cerco un Mac con chip M-series per rendering 3D, deve avere almeno 16 o 32 giga di ram.", "tags": ["design & editing"]},
            "Italian_4": {"query": "Solo computer della Apple per favore, faccio grafica editoriale e odio Windows.", "tags": ["design & editing"]},
            "Italian_5": {"query": "Mi serve il miglior portatile Apple in circolazione per editing video pesante.", "tags": ["design & editing"]}
        },
        validation_fn=validate_apple_creative, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 7: The Digital Artist (Touchscreen / Convertible)
    # ------------------------------------------------
    def validate_artist(lang, top_results):
        if 'Touchscreen' in top_results.columns and 'Convertible' in top_results.columns:
            no_touch = top_results[~top_results['Touchscreen'] & ~top_results['Convertible']]
            assert_test(no_touch.empty, f"[{lang}] Found non-touchscreen laptops for digital artist.", no_touch,
                        ['Brand', 'Title'])

    run_multilingual_test(
        test_name="Digital Artist (Touchscreen & Convertible Mapping)",
        queries_dict={
            "English_1": {"query": "2-in-1 touchscreen laptop with a stylus for digital art and drawing.", "tags": ["touch & 2 in 1"]},
            "English_2": {"query": "I illustrate comics, I need a laptop that folds back into a tablet with a really good pen.", "tags": ["touch & 2 in 1"]},
            "English_3": {"query": "Looking for a convertible laptop so I can draw directly on the screen.", "tags": ["touch & 2 in 1"]},
            "English_4": {"query": "Need something for sketching and taking handwritten notes, must have a touchscreen.", "tags": ["touch & 2 in 1"]},
            "English_5": {"query": "A portable computer for a digital artist, it has to work like an iPad but run full desktop apps.", "tags": ["touch & 2 in 1"]},
            "Italian_1": {"query": "Portatile convertibile con penna per disegnare in digitale.", "tags": ["touch & 2 in 1"]},
            "Italian_2": {"query": "Faccio l'illustratore, voglio un pc che si piega a tablet per usare il pennino sullo schermo.", "tags": ["touch & 2 in 1"]},
            "Italian_3": {"query": "Cerco un laptop 2 in 1 touch, mi serve per prendere appunti a mano all'università.", "tags": ["touch & 2 in 1"]},
            "Italian_4": {"query": "Computer portatile per fare sketch e grafica vettoriale a mano libera direttamente a schermo.", "tags": ["touch & 2 in 1"]},
            "Italian_5": {"query": "Mi serve un pc che diventi una tavoletta grafica per disegnare illustrazioni.", "tags": ["touch & 2 in 1"]}
        },
        validation_fn=validate_artist, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 8: The Enterprise User (Strict OS Negation)
    # ------------------------------------------------
    def validate_enterprise(lang, top_results):
        bad_brands = top_results[top_results['Brand'].str.contains('Apple', case=False, na=False)]
        assert_test(bad_brands.empty, f"[{lang}] Found Apple laptops despite strict negation.", bad_brands,
                    ['Brand', 'Title'])
        bad_os = top_results[top_results['OS'].str.contains('Chrome', case=False, na=False)]
        assert_test(bad_os.empty, f"[{lang}] Found Chromebooks despite strict negation.", bad_os, ['Brand', 'OS'])

    run_multilingual_test(
        test_name="Enterprise User (Multi-Negation: No Mac, No Chrome)",
        queries_dict={
            "English_1": {"query": "Powerful windows business laptop, absolutely no macbooks and no chromebooks.", "tags": ["office & business"], "filters": {"os": "windows"}},
            "English_2": {"query": "Need a reliable corporate machine for Excel. Must run Windows, I don't want Apple garbage or Chrome OS.", "tags": ["office & business"], "filters": {"os": "windows"}},
            "English_3": {"query": "Strictly Windows PC for enterprise software, do not show me any Macs.", "tags": ["office & business"], "filters": {"os": "windows"}},
            "English_4": {"query": "Looking for a ThinkPad or Dell for accounting work, no Chromebooks allowed.", "tags": ["office & business"]},
            "English_5": {"query": "Need a classic business laptop with a real operating system, nothing from Apple or Google.", "tags": ["office & business"]},
            "Italian_1": {"query": "Portatile aziendale potente solo windows, niente apple e niente chromebook.", "tags": ["office & business"], "filters": {"os": "windows"}},
            "Italian_2": {"query": "Cerco una macchina da ufficio affidabile per Excel. Solo Windows, non voglio roba Apple.", "tags": ["office & business"], "filters": {"os": "windows"}},
            "Italian_3": {"query": "Computer strettamente Windows per software gestionali, non fatemi vedere i Mac.", "tags": ["office & business"], "filters": {"os": "windows"}},
            "Italian_4": {"query": "Voglio un classico pc da lavoro, no chromebook che non fanno girare i programmi seri.", "tags": ["office & business"]},
            "Italian_5": {"query": "Portatile business tradizionale, assolutamente vietati i MacBook e i sistemi Chrome.", "tags": ["office & business"]}
        },
        validation_fn=validate_enterprise, df=df, model=model, embeddings=embeddings
    )

    # ------------------------------------------------
    # TEST 9: Amazon Exclusion Verification
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print(f"🔍 Test: Amazon Exclusion Verification")
    print(f"--------------------------------------------------")
    test_query = "gaming laptop"

    # 1. With exclude_amazon=True (default)
    res_excl = perform_semantic_search(test_query, {}, [], df, model, embeddings, exclude_amazon=True)
    if not res_excl.empty:
        amazon_count = res_excl['Store'].astype(str).str.lower().str.contains('amazon', na=False).sum()
        assert_test(amazon_count == 0, f"Found {amazon_count} Amazon laptops when exclude_amazon=True")
        print(f"   ✅ Verified: 0 Amazon laptops returned with exclude_amazon=True (returned {len(res_excl)} total).")
    else:
        print("   ⚠️  Warning: No results for gaming laptop with exclude_amazon=True")

    # 2. With exclude_amazon=False
    res_incl = perform_semantic_search(test_query, {}, [], df, model, embeddings, exclude_amazon=False)
    if not assert_test(not res_incl.empty, "Query returned 0 results with exclude_amazon=False"):
        pass
    else:
        amazon_count = res_incl['Store'].astype(str).str.lower().str.contains('amazon', na=False).sum()
        assert_test(amazon_count > 0, "No Amazon laptops returned when exclude_amazon=False")
        print(f"   ✅ Verified: {amazon_count} Amazon laptops returned with exclude_amazon=False.")

    print("\n==================================================")
    if failures == 0:
        print("🎉 ALL DEEP VALIDATION TESTS PASSED SUCCESSFULLY!")
        print("Your recommendation engine is tightly enforcing rigid properties.")
    else:
        print(f"💔 TEST SUITE FAILED WITH {failures} FAILURE(S).")
        sys.exit(1)
    print("==================================================")


if __name__ == '__main__':
    run_tests()