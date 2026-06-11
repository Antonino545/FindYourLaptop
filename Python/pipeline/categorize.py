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
    workstation_cpus = 'xeon|i9|ryzen-9|ryzen 9|threadripper|m1-pro|m1-max|m2-pro|m2-max|m3-pro|m3-max|m4-pro|m4-max'
    workstation_gpus = 'quadro|firepro|radeon-pro|rtx-a|t1000|t2000|t3000|t4000|t5000|rtx-3070|rtx-3080|rtx-4070|rtx-4080|rtx-4090|rx-6800|rx-6900|rx-7800|rx-7900'
    is_workstation = (
        (ram >= 16) &
        cpu.str.contains(workstation_cpus, na=False) &
        (gpu.str.contains(workstation_gpus, na=False) | brand.str.contains('apple', na=False))
    )

    # 2. Creative
    creative_keywords = [
        'macbook pro', 'studiobook', 'conceptd', 'creator', 'zenbook pro', 'proart',
        'surface studio', 'spectre x360', 'envy 15', 'xps 15', 'xps 17',
        'mac studio', 'studio edition', 'creator series', 'creator z',
        'yoga creator', 'legion slim', 'ideapad creator'
    ]
    has_creative_keyword = (
        title.str.contains('|'.join(creative_keywords), na=False) |
        description.str.contains('|'.join(creative_keywords), na=False) |
        store_cat.str.contains('grafico', na=False)
    )
    apple_m_creative = (
        cpu.str.contains('m', na=False) &
        brand.str.contains('apple', na=False) &
        ((year >= 2020) | (year == 0))
    )
    high_performance_spec = (
        cpu.str.contains(r'i7|i9|r7|r9|ryzen-7|ryzen-9|ryzen 7|ryzen 9|m1-pro|m1-max|m2-pro|m2-max|m3-pro|m3-max|-[0-9]*h|-[0-9]*hx|-[0-9]*hk|-[0-9]*hs', na=False) &
        (dedicated == True) &
        (ram >= 16)
    )
    high_res_spec = (
        (title.str.contains('2560x|2880x|3000x|3200x|3840x|4k|3k|uhd|qhd|retina', na=False) |
         description.str.contains('2560x|2880x|3000x|3200x|3840x|4k|3k|uhd|qhd|retina', na=False)) &
        (dedicated == True)
    )
    is_creative = has_creative_keyword | apple_m_creative | high_performance_spec | high_res_spec

    # 3. Travel
    is_travel = (screen > 0) & (screen <= 14.5) & (weight_kg > 0) & (weight_kg <= 1.5)

    # 4. Everyday
    everyday_cpus = 'celeron|pentium|i3|r3|ryzen-3|ryzen 3|athlon|a9|a6|a4|a12|a10|a8|a-series|amd-a-series|mediatek'
    is_everyday = (
        (ram <= 8) &
        (cpu.str.contains(everyday_cpus, na=False) | (ram <= 4))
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
    office_cpus = 'i5|i7|ryzen-5|ryzen-7|ryzen 5|ryzen 7|u-series|p-series|m1|m2|m3'
    has_high_gpu = gpu.str.contains('rtx|rx-', na=False)
    is_office = (
        (ram >= 8) & (ram <= 32) &
        cpu.str.contains(office_cpus, na=False) &
        ~has_high_gpu &
        ((weight_kg > 0) & (weight_kg <= 2.2))
    )

    # 7. Gaming
    gaming_keywords = [
        'gaming', 'gamer', 'game', 'rog', 'republic of gamers', 'tuf', 'strix',
        'zephyrus', 'predator', 'nitro', 'helios', 'alienware', 'omen',
        'pavilion gaming', 'legion', 'razer', 'blade'
     ]
    has_gaming_keyword = (
        title.str.contains('|'.join(gaming_keywords), na=False) |
        description.str.contains('|'.join(gaming_keywords), na=False) |
        store_cat.str.contains('gaming', na=False)
    )
    has_gaming_gpu = gpu.str.contains('rtx|gtx|rx-|arc|radeon-rx', na=False)
    has_gaming_refresh = (
        title.str.contains('120hz|144hz|165hz|240hz|360hz', na=False) |
        description.str.contains('120hz|144hz|165hz|240hz|360hz', na=False)
    )
    is_gaming = (
        (has_gaming_keyword | has_gaming_gpu | has_gaming_refresh) &
        ~cpu.str.contains('celeron|pentium|i3|ryzen-3|ryzen 3', na=False) &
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
