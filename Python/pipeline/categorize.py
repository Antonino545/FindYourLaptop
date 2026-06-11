"""
pipeline/categorize.py
-----------------------
Assign laptop categories based on hardware specs and keywords matching Category.ipynb.
"""

import re
import pandas as pd

def categorize(df: pd.DataFrame) -> pd.DataFrame:
    """
    Add a 'MultiCategories' column to the laptop DataFrame.
    """
    df = df.copy()

    # Fill NaN values for category matching
    cpu = df["CPU"].fillna("").astype(str).str.lower()
    gpu = df["GPU"].fillna("").astype(str).str.lower()
    brand = df["Brand"].fillna("").astype(str).str.lower()
    title = df["Title"].fillna("").astype(str).str.lower()
    description = df.get("Description", pd.Series("", index=df.index)).fillna("").astype(str).str.lower()
    store_cat = df.get("Category", pd.Series("", index=df.index)).fillna("").astype(str).str.lower()
    
    ram = pd.to_numeric(df["RAM"], errors="coerce").fillna(0).astype(float)
    price = pd.to_numeric(df["Price"], errors="coerce").fillna(0).astype(float)
    screen = pd.to_numeric(df["ScreenSize"], errors="coerce").fillna(0).astype(float)
    weight_kg = pd.to_numeric(df["ItemWeightKg"], errors="coerce").fillna(0).astype(float)
    dedicated = df["DedicatedGPU"].astype(bool)
    year = pd.to_numeric(df["Year"], errors="coerce").fillna(0).astype(int)

    # 1. Workstation
    cpu_models_ws = 'xeon|i9|ryzen-9|ryzen-7|r7|r9|iu7|iu9|threadripper'
    cpu_models_not_ws = 'i5|i3|celeron|pentium|athlon|a9|a6|a4|a12|a10|a8|a-series|intel-core-duo|intel-core-2-duo'
    gpu_keywords_ws = 'quadro|firepro|radeon-pro|t1000|t2000|t3000|t4000|t5000|rtx-a2000|rtx-a3000|rtx-a4000|rtx-a5000|rtx'
    apple_m_series_ws = 'apple-m4-pro|apple-m4-max|apple-m3-pro|apple-m3-max|apple-m2-pro|apple-m2-max|apple-m1-pro|apple-m1-max'

    workstation_non_apple = (
        cpu.str.contains(cpu_models_ws, na=False) &
        ~cpu.str.contains(cpu_models_not_ws, na=False) &
        (ram >= 16) &
        gpu.str.contains(gpu_keywords_ws, na=False)
    )
    workstation_apple = (
        cpu.str.contains(apple_m_series_ws, na=False) &
        (ram >= 16)
    )
    is_workstation = workstation_non_apple | workstation_apple

    # 2. Creative
    creative_keywords = [
        'macbook pro', 'studiobook', 'conceptd', 'creator', 'zenbook pro', 'proart',
        'surface studio', 'spectre x360', 'envy 15', 'xps 15', 'xps 17',
        'mac studio', 'studio edition', 'creator series', 'creator z',
        'yoga creator', 'legion slim', 'ideapad creator'
    ]
    creative_cpu_patterns = r'i7|i9|r7|r9|iu7|iu9|h|hx|hk|m1-pro|m1-max|m2-pro|m2-max|m3-pro|m3-max'

    is_creative = (
        title.str.contains('|'.join(creative_keywords), na=False) |
        description.str.contains('|'.join(creative_keywords), na=False) |
        (
            cpu.str.contains('m', na=False) &
            brand.str.contains('apple', na=False) &
            ((year >= 2020) | (year == 0))
        ) |
        (
            cpu.str.contains(creative_cpu_patterns, na=False) &
            (dedicated == True)
        ) |
        store_cat.str.contains('grafico', na=False)
    )

    # 3. Travel
    is_travel = (weight_kg <= 1.5) & (screen <= 15.0)

    # 4. Everyday
    everyday_cpus = 'celeron|pentium|i3|i5|r3|r5|athlon|a9|a6|a4|a12|a10|a8|a-series|amd-a-series'
    is_everyday = (
        (cpu.str.contains(everyday_cpus, na=False) & (ram <= 8)) |
        store_cat.str.contains('family-home|everyday', na=False)
    )

    # 5. Professional
    prof_cpu_filter = cpu.str.contains('i7|i9|r7|r9|h|hx|hk|xeon|m', na=False)
    prof_gpu_apple_filter = (
        (dedicated == True) |
        (
            cpu.str.contains('m', na=False) &
            brand.str.contains('apple', na=False) &
            ((year >= 2020) | (year == 0))
        )
    )
    is_professional = (
        prof_cpu_filter &
        (ram >= 16) &
        screen.between(15.0, 17.0, inclusive="both") &
        prof_gpu_apple_filter
    )

    # 6. Office
    office_cpu_models = 'i5|i7|ryzen-5|ryzen-7|u-series|p-series|r5|r7|iu5|iu7|m1|m2|m3'
    office_not_cpu_models = 'celeron|pentium|i3|i9|ryzen-3|ryzen-9|h-series|hx|hk|threadripper|xeon|m1-pro|m1-max|m2-pro|m2-max|m3-pro|m3-max'
    is_office = (
        (
            cpu.str.contains(office_cpu_models, na=False) &
            ~cpu.str.contains(office_not_cpu_models, na=False)
        ) |
        store_cat.str.contains('office', na=False)
    ) & (ram >= 8) & (ram <= 32)

    # 7. Gaming
    gaming_keywords = [
        'gaming', 'gamer', 'game', 'rog', 'republic of gamers', 'tuf', 'strix',
        'zephyrus', 'predator', 'nitro', 'helios', 'alienware', 'omen',
        'pavilion gaming', 'legion', 'razer', 'blade', '144hz', '165hz', '240hz', '360hz'
    ]
    is_gaming = (
        (
            title.str.contains('|'.join(gaming_keywords), na=False) |
            description.str.contains('|'.join(gaming_keywords), na=False) |
            store_cat.str.contains('gaming', na=False)
        ) &
        ~cpu.str.contains('celeron|pentium', na=False) &
        (dedicated == True)
    )

    # 8. Education
    education_words = [
        'education', 'student', 'school', 'college', 'university', 'classroom',
        'study', 'learning', 'academic', 'homework', 'notebook', 'chromebook'
    ]
    is_education = (
        (
            title.str.contains('|'.join(education_words), na=False) |
            description.str.contains('|'.join(education_words), na=False) |
            store_cat.str.contains('education', na=False)
        ) &
        (ram >= 8) & (ram <= 16) &
        (price <= 900.0)
    )

    # Combine categories
    category_dfs = {
        'workstation': is_workstation,
        'creative': is_creative,
        'travel': is_travel,
        'education': is_education,
        'gaming': is_gaming,
        'everyday': is_everyday,
        'professional': is_professional,
        'office': is_office
    }

    # Build MultiCategories as sorted comma-separated string per laptop
    all_labels = pd.DataFrame(
        {cat: flags.values for cat, flags in category_dfs.items()},
        index=df.index,
    )

    df["MultiCategories"] = all_labels.apply(
        lambda row: ", ".join(sorted(cat for cat, match in row.items() if match)) or "uncategorized",
        axis=1,
    )

    return df
