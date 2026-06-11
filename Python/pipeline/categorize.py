"""
pipeline/categorize.py
-----------------------
Assign laptop categories based on hardware specs and keywords.

Public API
----------
    categorize(df: pd.DataFrame) -> pd.DataFrame
        Input  : standardized DataFrame (after parsers have run).
        Output : same DataFrame with a 'MultiCategories' column added.
                 Each value is a comma-separated list of matching categories,
                 e.g. "gaming, office" or "travel".

Categories
----------
    gaming       — dedicated GPU + gaming brand keywords or high refresh rate
    workstation  — pro GPU or Apple M-Pro/Max + ≥16 GB RAM
    creative     — high-performance CPU + dedicated GPU, or known creative brands
    professional — high-end CPU + ≥16 GB RAM + 15–17" screen
    office       — mid-tier CPU + 8–32 GB RAM
    education    — budget laptop with ≤16 GB RAM + affordable price
    travel       — lightweight (≤1.5 kg) + ≤15" screen
    everyday     — entry-level CPU or ≤8 GB RAM
"""

import pandas as pd


# ---------------------------------------------------------------------------
# Keyword lists
# ---------------------------------------------------------------------------

_GAMING_KEYWORDS = [
    "gaming", "gamer", "game", "rog", "republic of gamers", "tuf", "strix",
    "zephyrus", "predator", "nitro", "helios", "alienware", "omen",
    "pavilion gaming", "legion", "razer", "blade",
    "144hz", "144 hz", "165hz", "165 hz", "240hz", "240 hz", "360hz", "360 hz",
]

_CREATIVE_TITLE_KEYWORDS = [
    "macbook pro", "studiobook", "conceptd", "creator", "zenbook pro", "proart",
    "surface studio", "spectre x360", "envy 15", "xps 15", "xps 17",
    "mac studio", "studio edition", "creator series", "creator z",
    "yoga creator", "legion slim", "ideapad creator",
]

_EDUCATION_KEYWORDS = [
    "education", "student", "school", "college", "university", "classroom",
    "study", "learning", "academic", "homework", "notebook", "chromebook",
]

_WORKSTATION_GPU_KEYWORDS = [
    "quadro", "firepro", "radeon-pro",
    "t1000", "t2000", "t3000", "t4000", "t5000",
    "rtx-a2000", "rtx-a3000", "rtx-a4000", "rtx-a5000", "rtx-a5500",
]

_APPLE_M_PRO_MAX = [
    "apple-m1-pro", "apple-m1-max", "apple-m1-ultra",
    "apple-m2-pro", "apple-m2-max", "apple-m2-ultra",
    "apple-m3-pro", "apple-m3-max", "apple-m3-ultra",
    "apple-m4-pro", "apple-m4-max",
]

_WORKSTATION_CPU_INCLUDE = ["xeon", "i9", "ryzen-9", "r9", "threadripper"]
_WORKSTATION_CPU_EXCLUDE = ["i5", "i3", "celeron", "pentium", "athlon", "a4", "a6", "a8", "a10", "a12"]

_CREATIVE_CPU_PATTERN = r"i7|i9|r7|r9|m1-pro|m1-max|m2-pro|m2-max|m3-pro|m3-max"

_EVERYDAY_CPUS = [
    "celeron", "pentium", "i3", "i5", "r3", "r5", "athlon",
    "a4", "a6", "a8", "a10", "a12",
]

_OFFICE_CPU_INCLUDE = ["i5", "i7", "r5", "r7", "m1", "m2", "m3"]
_OFFICE_CPU_EXCLUDE = [
    "celeron", "pentium", "i3", "i9", "r3", "r9",
    "threadripper", "xeon", "m1-pro", "m1-max", "m2-pro", "m2-max", "m3-pro", "m3-max",
]

_PROFESSIONAL_CPUS = ["i7", "i9", "r7", "r9", "xeon"]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _contains_any(series: pd.Series, keywords: list[str]) -> pd.Series:
    """Return a boolean Series — True if any keyword appears in the series value."""
    pattern = "|".join(map(str.lower, keywords))
    return series.astype(str).str.lower().str.contains(pattern, regex=True, na=False)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def categorize(df: pd.DataFrame) -> pd.DataFrame:
    """
    Add a 'MultiCategories' column to a standardized laptop DataFrame.

    Each laptop may belong to multiple categories. The column value is a
    sorted, comma-separated string (e.g. "gaming, office").

    Parameters
    ----------
    df : pd.DataFrame
        Must contain at least: CPU, GPU, RAM, DedicatedGPU, Brand,
        Title, ScreenSize, ItemWeightKg, Price, Year, Category (raw from store).

    Returns
    -------
    pd.DataFrame
        Original DataFrame with 'MultiCategories' added.
    """
    df = df.copy()

    # Convenience aliases
    cpu         = df["CPU"].astype(str).str.lower()
    gpu         = df["GPU"].astype(str).str.lower()
    title       = df["Title"].astype(str).str.lower()
    description = df.get("Description", pd.Series("", index=df.index)).astype(str).str.lower()
    brand       = df["Brand"].astype(str)
    store_cat   = df.get("Category", pd.Series("", index=df.index)).fillna("").astype(str).str.lower()
    ram         = df["RAM"].astype(float)
    price       = df["Price"].astype(float)
    screen      = df["ScreenSize"].astype(float)
    weight_kg   = df["ItemWeightKg"].astype(float)
    dedicated   = df["DedicatedGPU"].astype(bool)
    year        = df["Year"].astype(int)

    # ---- Gaming ----------------------------------------------------------------
    has_gaming_kw = _contains_any(title, _GAMING_KEYWORDS) | _contains_any(description, _GAMING_KEYWORDS) | _contains_any(store_cat, ["gaming"])
    is_gaming = (
        has_gaming_kw
        & dedicated
        & ~cpu.str.contains("celeron|pentium", na=False)
    )

    # ---- Workstation -----------------------------------------------------------
    ws_gpu_match = _contains_any(gpu, _WORKSTATION_GPU_KEYWORDS)
    ws_cpu_match = (
        cpu.str.contains("|".join(_WORKSTATION_CPU_INCLUDE), na=False)
        & ~cpu.str.contains("|".join(_WORKSTATION_CPU_EXCLUDE), na=False)
    )
    apple_m_pro = cpu.str.contains("|".join(_APPLE_M_PRO_MAX), na=False)

    is_workstation = (
        (ws_gpu_match & ws_cpu_match & (ram >= 16))
        | (apple_m_pro & (ram >= 16))
    )

    # ---- Creative --------------------------------------------------------------
    is_apple_creative = (
        brand.str.contains("Apple", case=False, na=False)
        & cpu.str.contains(r"m\d", na=False)
        & ((year >= 2020) | (year == 0))
    )
    is_creative = (
        _contains_any(title, _CREATIVE_TITLE_KEYWORDS)
        | _contains_any(description, _CREATIVE_TITLE_KEYWORDS)
        | is_apple_creative
        | (cpu.str.contains(_CREATIVE_CPU_PATTERN, na=False) & dedicated)
        | store_cat.str.contains("grafico|creative", na=False)
    )

    # ---- Travel ----------------------------------------------------------------
    is_travel = (weight_kg > 0.1) & (weight_kg <= 1.5) & (screen <= 15.0)

    # ---- Education -------------------------------------------------------------
    is_education = (
        (
            _contains_any(title, _EDUCATION_KEYWORDS)
            | _contains_any(description, _EDUCATION_KEYWORDS)
            | store_cat.str.contains("education", na=False)
        )
        & (ram >= 4) & (ram <= 16)
        & ((price <= 900.0) | (price == 0.0))
        & (weight_kg <= 2.0)
    )

    # ---- Everyday --------------------------------------------------------------
    is_everyday = (
        cpu.str.contains("|".join(_EVERYDAY_CPUS), na=False) & (ram <= 8)
    ) | store_cat.str.contains("family-home|everyday", na=False)

    # ---- Professional ----------------------------------------------------------
    is_professional = (
        cpu.str.contains("|".join(_PROFESSIONAL_CPUS), na=False)
        & (ram >= 16)
        & screen.between(15.0, 17.0, inclusive="both")
        & (dedicated | is_apple_creative)
    )

    # ---- Office ----------------------------------------------------------------
    is_office = (
        (
            cpu.str.contains("|".join(_OFFICE_CPU_INCLUDE), na=False)
            & ~cpu.str.contains("|".join(_OFFICE_CPU_EXCLUDE), na=False)
        )
        | store_cat.str.contains("office", na=False)
    ) & (ram >= 8) & (ram <= 32)

    # ---- Combine ---------------------------------------------------------------
    category_flags = {
        "gaming":       is_gaming,
        "workstation":  is_workstation,
        "creative":     is_creative,
        "professional": is_professional,
        "office":       is_office,
        "education":    is_education,
        "travel":       is_travel,
        "everyday":     is_everyday,
    }

    # Build MultiCategories as sorted comma-separated string per laptop
    all_labels = pd.DataFrame(
        {cat: flags.values for cat, flags in category_flags.items()},
        index=df.index,
    )

    df["MultiCategories"] = all_labels.apply(
        lambda row: ", ".join(sorted(cat for cat, match in row.items() if match)) or "uncategorized",
        axis=1,
    )

    return df
