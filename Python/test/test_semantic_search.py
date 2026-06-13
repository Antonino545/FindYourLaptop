"""
Python/test_semantic_search.py
------------------------------
Correctness test suite for the dynamic COCOS-based semantic search.
Runs assertions on categories to ensure Celerons, Pentiums, and integrated GPUs
do not leak into high-performance queries, and weight/screens are respected for travel queries.
"""

import os
import sys
import numpy as np
import pandas as pd

# Add Python directory to path so imports work correctly
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from sentence_transformers import SentenceTransformer
from webapp.SemanticSearch import perform_semantic_search

def run_tests():
    print("==================================================")
    print("🧪 STARTING SEMANTIC SEARCH CORRECTNESS TEST SUITE")
    print("==================================================")

    # 1. Load data
    base_dir = os.path.dirname(os.path.abspath(__file__))
    laptop_path = os.path.join(base_dir, "../../data/LaptopDataCleanedCategory.parquet")
    embeddings_path = os.path.join(base_dir, "../../data/laptop_embeddings.npy")

    if not os.path.exists(laptop_path) or not os.path.exists(embeddings_path):
        print("❌ Error: Parquet dataset or embeddings not found. Please run the pipeline first.")
        sys.exit(1)

    print("📖 Loading dataset and pre-computed embeddings...")
    df = pd.read_parquet(laptop_path)
    embeddings = np.load(embeddings_path)
    print(f"Loaded {len(df)} laptops successfully.")

    print("🤖 Loading SentenceTransformer model ('paraphrase-multilingual-MiniLM-L12-v2')...")
    model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
    print("Model loaded successfully.")

    failures = 0

    # ------------------------------------------------
    # TEST 1: Workstation Queries
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 1: Workstation Query Correctness")
    print("--------------------------------------------------")
    query = "workstation per modellazione 3D"
    res = perform_semantic_search(query, {}, df, model, embeddings)
    
    if res.empty:
        print("❌ FAILED: Workstation query returned 0 results.")
        failures += 1
    else:
        print(f"Found {len(res)} workstation candidates.")
        
        # Rigid Check A: No Celerons, Pentiums, or Atoms
        bad_cpus = res[res['CPU'].str.contains('celeron|pentium|atom', case=False, na=False)]
        if not bad_cpus.empty:
            print(f"❌ FAILED: Found {len(bad_cpus)} low-end CPUs in workstation search results:")
            print(bad_cpus[['Brand', 'Title', 'CPU', 'Price']])
            failures += 1
        else:
            print("✅ PASSED: No Celerons, Pentiums, or Atoms in workstation results.")

        # Rigid Check B: No Integrated GPUs (Workstations require Dedicated GPU in COCOS)
        integrated_gpus = res[res['GPU'].str.contains('intel|uhd|integrated|graphics', case=False, na=False) & ~res['DedicatedGPU'].astype(bool)]
        # Allow Apple silicon integrated M-series GPUs
        integrated_gpus = integrated_gpus[~integrated_gpus['Brand'].str.contains('Apple', case=False, na=False)]
        if not integrated_gpus.empty:
            print(f"❌ FAILED: Found {len(integrated_gpus)} integrated GPUs in workstation search results:")
            print(integrated_gpus[['Brand', 'Title', 'GPU', 'Price']])
            failures += 1
        else:
            print("✅ PASSED: No integrated non-Apple GPUs in workstation results.")

    # ------------------------------------------------
    # TEST 2: Gaming Queries
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 2: Gaming Query Correctness")
    print("--------------------------------------------------")
    query = "computer da gaming per giocare a Cyberpunk"
    res = perform_semantic_search(query, {}, df, model, embeddings)
    
    if res.empty:
        print("❌ FAILED: Gaming query returned 0 results.")
        failures += 1
    else:
        print(f"Found {len(res)} gaming candidates.")
        
        # Rigid Check A: Must have Dedicated GPU (Gaming rigid property: DedicatedGPU = true)
        no_dedicated = res[res['DedicatedGPU'].astype(bool) == False]
        if not no_dedicated.empty:
            print(f"❌ FAILED: Found {len(no_dedicated)} laptops without dedicated GPU in gaming results:")
            print(no_dedicated[['Brand', 'Title', 'GPU', 'DedicatedGPU']])
            failures += 1
        else:
            print("✅ PASSED: All gaming results have dedicated GPUs.")

    # ------------------------------------------------
    # TEST 3: Travel / Portability Queries
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 3: Travel/Portability Query Correctness")
    print("--------------------------------------------------")
    query = "portatile molto leggero e sottile per viaggiare"
    res = perform_semantic_search(query, {}, df, model, embeddings)
    
    if res.empty:
        print("❌ FAILED: Travel query returned 0 results.")
        failures += 1
    else:
        print(f"Found {len(res)} travel candidates.")
        
        # Rigid Check A: Must be light and small (Travel rigid property: weight <= 1.5, screen <= 14.5)
        # Note: We parse weights and screen sizes dynamically from dataset to verify
        heavy_laptops = res[pd.to_numeric(res['ItemWeightKg'], errors='coerce') > 1.5]
        large_laptops = res[pd.to_numeric(res['ScreenSize'], errors='coerce') > 14.5]
        
        if not heavy_laptops.empty:
            print(f"❌ FAILED: Found {len(heavy_laptops)} laptops heavier than 1.5 kg in travel results:")
            print(heavy_laptops[['Brand', 'Title', 'ItemWeightKg']])
            failures += 1
        else:
            print("✅ PASSED: All travel laptops weigh 1.5 kg or less.")

        if not large_laptops.empty:
            print(f"❌ FAILED: Found {len(large_laptops)} laptops with screens larger than 14.5 inches in travel results:")
            print(large_laptops[['Brand', 'Title', 'ScreenSize']])
            failures += 1
        else:
            print("✅ PASSED: All travel laptops have screens 14.5 inches or smaller.")

    # ------------------------------------------------
    # TEST 4: Score Range Validation
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 4: Score Range Correctness")
    print("--------------------------------------------------")
    query = "qualsiasi computer"
    res = perform_semantic_search(query, {}, df, model, embeddings)
    
    if res.empty:
        print("❌ FAILED: Basic query returned 0 results.")
        failures += 1
    else:
        out_of_bounds = res[(res['Score'] < 0.0) | (res['Score'] > 100.0)]
        if not out_of_bounds.empty:
            print(f"❌ FAILED: Found {len(out_of_bounds)} scores out of bounds (0-100):")
            print(out_of_bounds[['Brand', 'Title', 'Score']])
            failures += 1
        else:
            print("✅ PASSED: All affinity scores fall within the correct 0-100 range.")
    # ------------------------------------------------
    # TEST 5: Empty and whitespace queries
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 5: Empty and Whitespace Queries")
    print("--------------------------------------------------")
    for q in ["", "   ", "\n"]:
        try:
            res = perform_semantic_search(q, {}, df, model, embeddings)
            print(f"✅ PASSED: Query '{repr(q)}' handled without crash. Results returned: {len(res)}")
        except Exception as e:
            print(f"❌ FAILED: Query '{repr(q)}' crashed with: {e}")
            failures += 1

    # ------------------------------------------------
    # TEST 6: Conflicting Filters (Gaming under €200)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 6: Conflicting Intent vs Budget Filters")
    print("--------------------------------------------------")
    query = "un computer da gaming spettacolare"
    filters = {"budget": {"min": 50, "max": 200}}
    try:
        res = perform_semantic_search(query, filters, df, model, embeddings)
        bad_gaming = res[~res['DedicatedGPU'].astype(bool)]
        if not bad_gaming.empty:
            print(f"❌ FAILED: Found {len(bad_gaming)} non-gaming laptops in results because of budget restriction:")
            print(bad_gaming[['Brand', 'Title', 'Price', 'DedicatedGPU']])
            failures += 1
        else:
            print(f"✅ PASSED: Conflicting filters handled correctly. Return size: {len(res)}")
            if not res.empty:
                print("Laptops found matching both criteria:")
                print(res[['Brand', 'Title', 'Price', 'DedicatedGPU']])
    except Exception as e:
        print(f"❌ FAILED: Conflicting filters crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 7: Gibberish/No-match queries
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 7: Gibberish/No-match Queries")
    print("--------------------------------------------------")
    query = "lavatrice samsung banana xyz123"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        print(f"✅ PASSED: Gibberish query handled successfully. Return size: {len(res)}")
    except Exception as e:
        print(f"❌ FAILED: Gibberish query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 8: Special Characters and Very Long Queries
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 8: Special Characters and Extremely Long Queries")
    print("--------------------------------------------------")
    query = "!!!" * 100 + " gaming " + "???" * 100
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        no_dedicated = res[~res['DedicatedGPU'].astype(bool)]
        if not no_dedicated.empty:
            print(f"❌ FAILED: Special character gaming query leaked integrated GPUs:")
            failures += 1
        else:
            print("✅ PASSED: Long query with special characters handled and filtered correctly.")
    except Exception as e:
        print(f"❌ FAILED: Long query with special characters crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 9: Slang / Everyday query (Celerons ARE allowed here)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 9: Low-spec/Everyday query (Celerons allowed)")
    print("--------------------------------------------------")
    query = "un computer scassato economico solo per facebook e youtube"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Everyday query returned 0 results.")
            failures += 1
        else:
            celerons = res[res['CPU'].str.contains('celeron|pentium|atom', case=False, na=False)]
            print(f"✅ PASSED: Everyday query handled. Found {len(res)} results, including {len(celerons)} everyday cpus.")
    except Exception as e:
        print(f"❌ FAILED: Everyday query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 10: High Performance English
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 10: High Performance Query (English)")
    print("--------------------------------------------------")
    query = "I want a high performance laptop"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: High performance query returned 0 results.")
        failures += 1
    else:
        top10 = res.head(10)
        print(f"Found {len(res)} results. Checking top 10...")

        # No Celeron/Pentium/Atom in top 10
        bad_cpus = top10[top10['CPU'].str.contains('celeron|pentium|atom', case=False, na=False)]
        if not bad_cpus.empty:
            print(f"❌ FAILED: Found {len(bad_cpus)} low-end CPUs in top 10 high-performance results:")
            print(bad_cpus[['Brand', 'Title', 'CPU', 'RAM', 'Price']])
            failures += 1
        else:
            print("✅ PASSED: No Celeron/Pentium/Atom in top 10 high-performance results.")

        # Top 10 RAM >= 8
        ram_vals = pd.to_numeric(top10['RAM'], errors='coerce').fillna(0)
        low_ram = top10[ram_vals < 8]
        if not low_ram.empty:
            print(f"❌ FAILED: Found {len(low_ram)} laptops with RAM < 8GB in top 10 high-performance results:")
            print(low_ram[['Brand', 'Title', 'RAM', 'Price']])
            failures += 1
        else:
            print("✅ PASSED: All top 10 results have RAM >= 8GB.")

        # At least 50% dedicated GPU in top 10
        ded_count = top10['DedicatedGPU'].astype(bool).sum()
        if ded_count < len(top10) * 0.5:
            print(f"❌ FAILED: Only {ded_count}/{len(top10)} have dedicated GPU (expected >= 50%).")
            failures += 1
        else:
            print(f"✅ PASSED: {ded_count}/{len(top10)} have dedicated GPU (>= 50%).")

    # ------------------------------------------------
    # TEST 11: High Performance Italian
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 11: High Performance Query (Italian)")
    print("--------------------------------------------------")
    query = "voglio un portatile molto potente e veloce"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Italian high performance query returned 0 results.")
        failures += 1
    else:
        top10 = res.head(10)
        print(f"Found {len(res)} results. Checking top 10...")

        bad_cpus = top10[top10['CPU'].str.contains('celeron|pentium|atom', case=False, na=False)]
        if not bad_cpus.empty:
            print(f"❌ FAILED: Found {len(bad_cpus)} low-end CPUs in Italian high-performance results:")
            print(bad_cpus[['Brand', 'Title', 'CPU', 'RAM']])
            failures += 1
        else:
            print("✅ PASSED: No low-end CPUs in Italian high-performance results.")

        ram_vals = pd.to_numeric(top10['RAM'], errors='coerce').fillna(0)
        low_ram = top10[ram_vals < 8]
        if not low_ram.empty:
            print(f"❌ FAILED: Found {len(low_ram)} laptops with RAM < 8GB in Italian high-performance results.")
            failures += 1
        else:
            print("✅ PASSED: All top 10 results have RAM >= 8GB.")

    # ------------------------------------------------
    # TEST 12: Programming All Day
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 12: Programming All Day (Italian)")
    print("--------------------------------------------------")
    query = "ho bisogno di un computer per programmare tutto il giorno"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Programming query returned 0 results.")
        failures += 1
    else:
        top10 = res.head(10)
        ram_vals = pd.to_numeric(top10['RAM'], errors='coerce').fillna(0)
        low_ram = top10[ram_vals < 8]
        if not low_ram.empty:
            print(f"❌ FAILED: Found {len(low_ram)} laptops with RAM < 8GB for programming query:")
            print(low_ram[['Brand', 'Title', 'RAM']])
            failures += 1
        else:
            print(f"✅ PASSED: All {len(top10)} top results have RAM >= 8GB for programming.")

    # ------------------------------------------------
    # TEST 13: Kid's School Laptop
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 13: Kid's School Laptop (Casual English)")
    print("--------------------------------------------------")
    query = "need a laptop for my kid who just started middle school, nothing fancy"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Kid's school laptop query returned 0 results.")
        failures += 1
    else:
        print(f"✅ PASSED: Found {len(res)} results for kid's school laptop query.")

    # ------------------------------------------------
    # TEST 14: 4K Video Editing (Italian)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 14: 4K Video Editing (Italian)")
    print("--------------------------------------------------")
    query = "cerco qualcosa di potente per montaggio video 4K"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: 4K video editing query returned 0 results.")
        failures += 1
    else:
        top5 = res.head(5)
        print(f"Found {len(res)} results. Checking top 5...")

        ded_count = top5['DedicatedGPU'].astype(bool).sum()
        if ded_count == 0:
            print(f"❌ FAILED: No dedicated GPUs in top 5 for 4K video editing.")
            failures += 1
        else:
            print(f"✅ PASSED: {ded_count}/5 have dedicated GPU for 4K video editing.")

        ram_vals = pd.to_numeric(top5['RAM'], errors='coerce').fillna(0)
        high_ram = (ram_vals >= 16).sum()
        if high_ram < 3:
            print(f"⚠️ WARNING: Only {high_ram}/5 have RAM >= 16GB for 4K editing (expected majority).")
        else:
            print(f"✅ PASSED: {high_ram}/5 have RAM >= 16GB for 4K video editing.")

    # ------------------------------------------------
    # TEST 15: Best Bang for Buck Gaming
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 15: Best Bang for Buck Gaming (Slang English)")
    print("--------------------------------------------------")
    query = "give me the best bang for the buck gaming laptop"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Gaming value query returned 0 results.")
        failures += 1
    else:
        ded_count = res['DedicatedGPU'].astype(bool).sum()
        no_ded = len(res) - ded_count
        if no_ded > len(res) * 0.1:
            print(f"❌ FAILED: {no_ded}/{len(res)} results lack dedicated GPU for gaming query.")
            failures += 1
        else:
            print(f"✅ PASSED: {ded_count}/{len(res)} have dedicated GPU for budget gaming.")

    # ------------------------------------------------
    # TEST 16: Long Battery Life for Train Work
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 16: Long Battery for Train Work (Italian)")
    print("--------------------------------------------------")
    query = "portatile che dura tanto con la batteria per lavorare in treno"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Battery life query returned 0 results.")
        failures += 1
    else:
        print(f"✅ PASSED: Found {len(res)} results for long battery query.")

    # ------------------------------------------------
    # TEST 17: Architect CAD / Revit
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 17: Architect CAD/Revit (Professional English)")
    print("--------------------------------------------------")
    query = "I'm an architect, need something for AutoCAD and Revit"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Architect/CAD query returned 0 results.")
        failures += 1
    else:
        top5 = res.head(5)
        ram_vals = pd.to_numeric(top5['RAM'], errors='coerce').fillna(0)
        high_ram = (ram_vals >= 16).sum()
        ded_count = top5['DedicatedGPU'].astype(bool).sum()

        if ded_count == 0:
            print(f"❌ FAILED: No dedicated GPUs in top 5 for architect/CAD query.")
            failures += 1
        else:
            print(f"✅ PASSED: {ded_count}/5 have dedicated GPU for CAD/Revit work.")

        if high_ram < 2:
            print(f"⚠️ WARNING: Only {high_ram}/5 have RAM >= 16GB for CAD work.")
        else:
            print(f"✅ PASSED: {high_ram}/5 have RAM >= 16GB for CAD work.")

    # ------------------------------------------------
    # TEST 18: Cheap for Emails
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 18: Cheap for Emails (Casual English)")
    print("--------------------------------------------------")
    query = "just need something cheap for emails and web browsing"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Cheap/emails query returned 0 results.")
        failures += 1
    else:
        print(f"✅ PASSED: Found {len(res)} results for cheap browsing laptop.")

    # ------------------------------------------------
    # TEST 19: Touchscreen University Notes (Italian)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 19: Touchscreen University (Italian)")
    print("--------------------------------------------------")
    query = "laptop touchscreen convertibile per prendere appunti all'università"
    res = perform_semantic_search(query, {}, df, model, embeddings)

    if res.empty:
        print("❌ FAILED: Touchscreen university query returned 0 results.")
        failures += 1
    else:
        print(f"✅ PASSED: Found {len(res)} results for touchscreen university query.")
        if 'Touchscreen' in res.columns and 'Convertible' in res.columns:
            top10 = res.head(10)
            touch_or_conv = ((top10['Touchscreen'].astype(bool)) | (top10['Convertible'].astype(bool))).sum()
            print(f"   ℹ️  {touch_or_conv}/{len(top10)} of top 10 are touchscreen or convertible.")

    # ------------------------------------------------
    # TEST 20: Mixed Language Gaming Budget
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 20: Mixed Language (IT+EN) Gaming Budget")
    print("--------------------------------------------------")
    query = "voglio un laptop per gaming under 1000 euro"
    filters = {"budget": {"min": 1, "max": 1000}}
    res = perform_semantic_search(query, filters, df, model, embeddings)

    if res.empty:
        print("⚠️ WARNING: Mixed language gaming budget query returned 0 results (may be strict filters).")
    else:
        ded_count = res['DedicatedGPU'].astype(bool).sum()
        price_ok = (pd.to_numeric(res['Price'], errors='coerce').fillna(0) <= 1000).all()
        if not price_ok:
            print("❌ FAILED: Some results exceed €1000 budget.")
            failures += 1
        else:
            print(f"✅ PASSED: All {len(res)} results within €1000 budget, {ded_count} with dedicated GPU.")

    # ------------------------------------------------
    # TEST 21: Typo Query
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 21: Typo-filled Query (Resilience)")
    print("--------------------------------------------------")
    query = "computr per giocare ai videogiochi"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("⚠️ WARNING: Typo query returned 0 results (embedding model could not interpret).")
        else:
            print(f"✅ PASSED: Typo query still returned {len(res)} results despite misspellings.")
    except Exception as e:
        print(f"❌ FAILED: Typo query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 22: Very Vague Query
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 22: Very Vague Query")
    print("--------------------------------------------------")
    query = "something good"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("⚠️ WARNING: Vague query returned 0 results.")
        else:
            print(f"✅ PASSED: Vague query returned {len(res)} results without crashing.")
    except Exception as e:
        print(f"❌ FAILED: Vague query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 23: Emojis and Twitch Streaming (Gen Z slang / Casual)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 23: Emojis and Twitch Streaming")
    print("--------------------------------------------------")
    query = "💻🔥 voglio un pc pazzesco per streamare su twitch con rtx 🚀"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Emoji query returned 0 results.")
            failures += 1
        else:
            top5 = res.head(5)
            # Should have no Celeron/Pentium/Atom in top 5
            bad_cpus = top5[top5['CPU'].str.contains('celeron|pentium|atom', case=False, na=False)]
            if not bad_cpus.empty:
                print(f"❌ FAILED: Found low-spec CPUs in top 5 for emoji query: {bad_cpus['CPU'].tolist()}")
                failures += 1
            else:
                print(f"✅ PASSED: Emoji query returned {len(res)} results. Top CPUs: {top5['CPU'].tolist()}")
    except Exception as e:
        print(f"❌ FAILED: Emoji query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 24: Contradictory filters fallback (Apple + Windows)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 24: Contradictory filters fallback (Apple + Windows)")
    print("--------------------------------------------------")
    query = "un macbook con sistema operativo windows"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Contradictory query returned 0 results (expected fallback).")
            failures += 1
        else:
            # Check that it didn't crash and returned results (either apple or windows)
            print(f"✅ PASSED: Contradictory query handled gracefully. Found {len(res)} results.")
    except Exception as e:
        print(f"❌ FAILED: Contradictory query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 25: Specific/Weird Use Case (Grandmother playing Tetris)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 25: Grandmother playing Tetris (Slang / Casual)")
    print("--------------------------------------------------")
    query = "portatile economico rosa per mia nonna che gioca a tetris"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Grandmother Tetris query returned 0 results.")
            failures += 1
        else:
            print(f"✅ PASSED: Grandmother Tetris query returned {len(res)} results.")
    except Exception as e:
        print(f"❌ FAILED: Grandmother Tetris query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 26: Starbucks Flex (Aesthetics / Premium thin & light)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 26: Starbucks Flex (Aesthetic / Premium)")
    print("--------------------------------------------------")
    query = "I want to flex at Starbucks with a beautiful lightweight laptop"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Starbucks Flex query returned 0 results.")
            failures += 1
        else:
            top5 = res.head(5)
            weights = pd.to_numeric(top5['ItemWeightKg'], errors='coerce').fillna(2.0)
            heavy_laptops = top5[weights > 2.0]
            if len(heavy_laptops) > 2:
                print(f"❌ FAILED: Found {len(heavy_laptops)} heavy laptops (> 2.0 kg) in top 5 for lightweight Starbucks query.")
                failures += 1
            else:
                print(f"✅ PASSED: Starbucks Flex query returned {len(res)} results. Weight of top results: {weights.tolist()}")
    except Exception as e:
        print(f"❌ FAILED: Starbucks Flex query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 27: Hacking like Mr. Robot (Specific jargon / movie reference)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 27: Mr. Robot Hacking Query")
    print("--------------------------------------------------")
    query = "voglio hackerare il mainframe della E-Corp tipo Mr. Robot con kali linux"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Mr. Robot query returned 0 results.")
            failures += 1
        else:
            print(f"✅ PASSED: Mr. Robot query returned {len(res)} results successfully.")
    except Exception as e:
        print(f"❌ FAILED: Mr. Robot query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 28: Brand Negation (Italian / Multi-negation)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 28: Brand Negation (Not Asus, Not Acer)")
    print("--------------------------------------------------")
    query = "laptop da gaming ma non Asus e non Acer"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Brand negation query returned 0 results.")
            failures += 1
        else:
            bad_brands = res[res['Brand'].str.lower().str.contains('asus|acer', na=False)]
            if not bad_brands.empty:
                print(f"❌ FAILED: Found negated brands in results: {bad_brands['Brand'].unique()}")
                failures += 1
            else:
                print(f"✅ PASSED: Brand negation query returned {len(res)} results. ASUS and Acer successfully excluded.")
    except Exception as e:
        print(f"❌ FAILED: Brand negation query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 29: OS Negation + Specific RAM (German)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 29: OS Negation + Spec (No Windows, 16GB RAM)")
    print("--------------------------------------------------")
    query = "Programmier-Laptop ohne Windows mit 16gb RAM"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: OS negation query returned 0 results.")
            failures += 1
        else:
            windows_laptops = res[res['OS'].str.lower().str.contains('windows', na=False)]
            wrong_ram = res[pd.to_numeric(res['RAM'], errors='coerce') != 16]
            if not windows_laptops.empty:
                print(f"❌ FAILED: Found Windows OS in results despite negation: {windows_laptops[['Brand', 'Title', 'OS']].head()}")
                failures += 1
            elif not wrong_ram.empty:
                print(f"❌ FAILED: Found RAM sizes other than 16GB: {wrong_ram['RAM'].unique()}")
                failures += 1
            else:
                print(f"✅ PASSED: OS negation & spec constraint query returned {len(res)} results successfully.")
    except Exception as e:
        print(f"❌ FAILED: OS negation query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 30: Highly Specific Spec Combo (English)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 30: Highly Specific Spec Combo (Dell, Ryzen 7, 16GB, 512GB)")
    print("--------------------------------------------------")
    query = "dell laptop ryzen 7 with 16gb ram and 512gb ssd"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Specific spec combo query returned 0 results.")
            failures += 1
        else:
            wrong_brand = res[~res['Brand'].str.lower().str.contains('dell', na=False)]
            wrong_cpu = res[~res['CPU'].str.lower().str.contains('r7|ryzen\\s*7', na=False)]
            wrong_ram = res[pd.to_numeric(res['RAM'], errors='coerce') != 16]
            wrong_storage = res[~res['Storage'].str.lower().str.contains('512', na=False)]
            
            if not wrong_brand.empty or not wrong_cpu.empty or not wrong_ram.empty or not wrong_storage.empty:
                print(f"❌ FAILED: Found non-matching specs in results:")
                if not wrong_brand.empty: print(f" - Wrong Brands: {wrong_brand['Brand'].unique()}")
                if not wrong_cpu.empty: print(f" - Wrong CPUs: {wrong_cpu['CPU'].unique()}")
                if not wrong_ram.empty: print(f" - Wrong RAMs: {wrong_ram['RAM'].unique()}")
                if not wrong_storage.empty: print(f" - Wrong Storages: {wrong_storage['Storage'].unique()}")
                failures += 1
            else:
                print(f"✅ PASSED: Specific spec combo query returned {len(res)} results matching all parameters.")
    except Exception as e:
        print(f"❌ FAILED: Specific spec combo query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 31: Multi-negation Portability (Spanish / French)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 31: Travel Query + Multi-negation (Not Apple, Not Chromebook)")
    print("--------------------------------------------------")
    query = "ordinateur portable léger pour voyager mais pas apple et sans chromebook"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Multi-negation travel query returned 0 results.")
            failures += 1
        else:
            bad_brands = res[res['Brand'].str.lower().str.contains('apple', na=False)]
            bad_os = res[res['OS'].str.lower().str.contains('chrome', na=False)]
            heavy_laptops = res[pd.to_numeric(res['ItemWeightKg'], errors='coerce') > 1.5]
            
            if not bad_brands.empty or not bad_os.empty or not heavy_laptops.empty:
                print(f"❌ FAILED: Violated constraints:")
                if not bad_brands.empty: print(f" - Found Apple brands: {bad_brands[['Brand', 'Title']]}")
                if not bad_os.empty: print(f" - Found Chrome OS: {bad_os[['Brand', 'Title', 'OS']]}")
                if not heavy_laptops.empty: print(f" - Found heavy laptops (>1.5kg): {heavy_laptops[['Brand', 'Title', 'ItemWeightKg']].head()}")
                failures += 1
            else:
                print(f"✅ PASSED: Multi-negation travel query returned {len(res)} results conforming to all exclusions and weight specs.")
    except Exception as e:
        print(f"❌ FAILED: Multi-negation travel query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 32: GPU Negation (Italian / French)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 32: GPU Negation (Without dedicated GPU)")
    print("--------------------------------------------------")
    query = "computer potente per ufficio ma senza scheda video dedicata"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: GPU negation query returned 0 results.")
            failures += 1
        else:
            dedicated_laptops = res[res['DedicatedGPU'].astype(bool) == True]
            if not dedicated_laptops.empty:
                print(f"❌ FAILED: Found dedicated GPUs in results despite negation: {dedicated_laptops[['Brand', 'Title', 'GPU']].head()}")
                failures += 1
            else:
                print(f"✅ PASSED: GPU negation query returned {len(res)} results. All have integrated graphics.")
    except Exception as e:
        print(f"❌ FAILED: GPU negation query crashed with: {e}")
        failures += 1

    # ------------------------------------------------
    # TEST 33: Brand Preference Boost (Windows, not Acer, prefer Lenovo)
    # ------------------------------------------------
    print("\n--------------------------------------------------")
    print("🔍 Test 33: Soft Brand Preference Boost + Negation + OS")
    print("--------------------------------------------------")
    query = "i want a laptop windows but not acer i prefer lenovo"
    try:
        res = perform_semantic_search(query, {}, df, model, embeddings)
        if res.empty:
            print("❌ FAILED: Preference query returned 0 results.")
            failures += 1
        else:
            bad_brands = res[res['Brand'].str.lower().str.contains('acer', na=False)]
            bad_os = res[~res['OS'].str.lower().str.contains('windows', na=False)]
            
            # Check if Lenovo laptops are present
            lenovo_laptops = res[res['Brand'].str.lower().str.contains('lenovo', na=False)]
            
            if not bad_brands.empty:
                print(f"❌ FAILED: Found negated brand (Acer) in results: {bad_brands['Brand'].unique()}")
                failures += 1
            elif not bad_os.empty:
                print(f"❌ FAILED: Found non-Windows OS in results: {bad_os['OS'].unique()}")
                failures += 1
            elif lenovo_laptops.empty:
                print("❌ FAILED: No Lenovo laptops found in the results.")
                failures += 1
            else:
                top_results = res.head(5)
                top_brands = top_results['Brand'].str.lower().tolist()
                
                if 'lenovo' not in top_brands:
                    print(f"❌ FAILED: Preferred brand Lenovo not in top 5 results: {top_brands}")
                    failures += 1
                else:
                    print(f"✅ PASSED: Preference query returned {len(res)} results. Acer/macOS excluded. Lenovo is in top 5: {top_brands}")
    except Exception as e:
        print(f"❌ FAILED: Preference query crashed with: {e}")
        failures += 1

    print("\n==================================================")
    if failures == 0:
        print("🎉 ALL TESTS PASSED SUCCESSFULLY WITH ZERO FAILURES!")
        print("Your semantic search fully respects all COCOS rigid properties.")
    else:
        print(f"💔 TEST SUITE FAILED WITH {failures} FAILURE(S).")
    print("==================================================")

if __name__ == '__main__':
    run_tests()
