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

    print("\n==================================================")
    if failures == 0:
        print("🎉 ALL TESTS PASSED SUCCESSFULLY WITH ZERO FAILURES!")
        print("Your semantic search fully respects all COCOS rigid properties.")
    else:
        print(f"💔 TEST SUITE FAILED WITH {failures} FAILURE(S).")
    print("==================================================")

if __name__ == '__main__':
    run_tests()
