"""
pipeline/parsers/storage.py
----------------------------
Parse and normalize laptop storage from product titles and raw fields.

Public API
----------
    parse_storage(title, raw_storage, ram_gb=0) -> str | None
        Returns a clean storage string like:
            "512 GB SSD"
            "1 TB SSD"
            "1 TB HDD + 256 GB SSD"
            "32 GB eMMC"
        Returns None if no storage can be determined.
"""

import re

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

# Capacity values (GB) that are legitimate laptop storage sizes.
# Values in this set that also match standard RAM sizes (e.g. 32, 64) are
# handled by context — if a keyword like 'RAM' or 'DDR' follows, we skip.
_VALID_STORAGE_GB: frozenset[int] = frozenset(
    {8, 16, 32, 64, 128, 180, 240, 256, 480, 500, 512,
     960, 1000, 1024, 1280, 1500, 2000, 2048, 3000, 4000, 4096}
)
_VALID_STORAGE_TB: frozenset[int] = frozenset({1, 2, 3, 4, 6, 8})

# Storage drive-type keywords (appear after the capacity)
_STORAGE_KEYWORDS = re.compile(
    r"\b(ssd|nvme|pcie|sata|m\.?2|hdd|hard[-\s]?drive|harddisk|emmc|flash|ufs)\b",
    re.IGNORECASE,
)
# RAM / VRAM context keywords (appear after the capacity) — skip these
_RAM_KEYWORDS = re.compile(
    r"\b(ram|ddr\d?|lpddr\d?|memory|soldered|dimm|dual[-\s]channel)\b",
    re.IGNORECASE,
)
_GPU_KEYWORDS = re.compile(
    r"\b(vram|gpu|graphics|rtx|gtx|geforce|radeon|video)\b",
    re.IGNORECASE,
)

# Pattern to find any capacity mention: "512 GB", "1TB", "2 T", etc.
_CAPACITY_RE = re.compile(
    r"\b(\d+(?:\.\d+)?)\s*(GB|TB|G\b|T\b)",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _to_gb(num: float, unit: str) -> float:
    """Convert a numeric value + unit to GB."""
    if "t" in unit.lower():
        return num * 1024
    return num


def _format_capacity(num: float, unit: str) -> str:
    """Return a clean human-readable capacity string like '512 GB' or '1 TB'."""
    unit_up = "TB" if "t" in unit.lower() else "GB"
    n = int(num) if num == int(num) else num
    return f"{n} {unit_up}"


def _classify_drive_type(suffix: str) -> str:
    """
    Determine the drive type from text that follows the capacity value.

    Returns one of: 'SSD', 'NVMe SSD', 'HDD', 'eMMC', 'SSD' (default).
    """
    s = suffix[:50].lower()
    if re.search(r"\b(nvme|pcie|m\.?2)\b", s):
        return "NVMe SSD"
    if re.search(r"\b(ssd|flash|ufs)\b", s):
        return "SSD"
    if re.search(r"\b(hdd|hard[-\s]?drive|harddisk)\b", s):
        return "HDD"
    if re.search(r"\bemmc\b", s):
        return "eMMC"
    if re.search(r"\bsata\b", s):
        return "SSD"  # SATA SSD in laptop context
    return "SSD"


def _is_ram_context(prefix: str, suffix: str) -> bool:
    """Return True if the capacity mention is surrounded by RAM context."""
    prefix_window = prefix[-20:].lower()
    suffix_window = suffix[:20].lower()
    return bool(
        _RAM_KEYWORDS.search(prefix_window)
        or _RAM_KEYWORDS.search(suffix_window)
    )


def _is_gpu_context(prefix: str) -> bool:
    """Return True if the capacity mention is preceded by GPU keywords (VRAM)."""
    return bool(_GPU_KEYWORDS.search(prefix[-20:]))


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def parse_storage(title, raw_storage=None, ram_gb: int = 0) -> str | None:
    """
    Extract and normalize storage configuration from a product title / raw field.

    Strategy
    ---------
    1. Scan the *title* for capacity mentions (e.g. "512 GB SSD").
       - Skip values followed by RAM keywords.
       - Skip values preceded by GPU keywords (VRAM).
       - Use the keyword that follows the capacity to identify drive type.
    2. If nothing found in title, fall back to *raw_storage* field.
       - Strip any sub-strings that look like system RAM.
    3. Normalize the result into a clean human-readable string.

    Parameters
    ----------
    title : any
        Product title string.
    raw_storage : any
        Raw storage field from the listing (fallback).
    ram_gb : int
        Already-parsed RAM in GB — used to avoid treating RAM as storage.

    Returns
    -------
    str | None
        Examples: "512 GB SSD", "1 TB HDD", "1 TB SSD + 256 GB SSD", "32 GB eMMC"

    Examples
    --------
    >>> parse_storage("Dell XPS 15 with 16GB RAM 512GB SSD", ram_gb=16)
    '512 GB SSD'
    >>> parse_storage("HP 14 4GB 32GB eMMC Chromebook", ram_gb=4)
    '32 GB eMMC'
    >>> parse_storage("Lenovo ThinkPad 8GB RAM 1TB HDD + 256GB SSD", ram_gb=8)
    '1 TB HDD + 256 GB SSD'
    """
    title_str = str(title) if title and str(title).lower() not in ("nan", "none", "") else ""
    raw_str = str(raw_storage) if raw_storage and str(raw_storage).lower() not in ("nan", "none", "") else ""

    found_parts: list[tuple[float, str, str, float]] = []  # (gb_val, capacity_str, drive_type, original_gb)

    # ---- Phase 1: scan title ------------------------------------------------
    if title_str:
        for m in _CAPACITY_RE.finditer(title_str):
            num_str = m.group(1)
            unit_str = m.group(2)
            try:
                num = float(num_str)
            except ValueError:
                continue

            unit_lower = unit_str.lower().rstrip()
            gb_val = _to_gb(num, unit_str)

            # Validate against known storage sizes
            if "t" in unit_lower:
                if int(num) not in _VALID_STORAGE_TB:
                    continue
            else:
                if int(gb_val) not in _VALID_STORAGE_GB:
                    continue

            prefix = title_str[:m.start()]
            suffix = title_str[m.end():]

            # Skip GPU VRAM
            if _is_gpu_context(prefix):
                continue

            # Skip RAM
            if _is_ram_context(prefix, suffix):
                continue

            # Additional skip: value equals known RAM size and no storage keyword follows
            if int(gb_val) == ram_gb and not _STORAGE_KEYWORDS.search(suffix[:30]):
                continue

            drive_type = _classify_drive_type(suffix)
            cap_str = _format_capacity(num, unit_str)
            found_parts.append((gb_val, cap_str, drive_type, num))

    # ---- Phase 2: fallback to raw_storage -----------------------------------
    if not found_parts and raw_str:
        # Remove RAM-looking sub-strings (e.g. "16GB RAM", "8GB DDR4")
        cleaned_raw = re.sub(
            r"\b\d+\s*GB\s*(RAM|DDR\d?|LPDDR\d?|MEMORY)\b",
            "",
            raw_str,
            flags=re.IGNORECASE,
        ).strip()

        # Also strip the exact RAM value if it appears alone
        if ram_gb:
            cleaned_raw = re.sub(
                rf"\b{ram_gb}\s*GB\b", "", cleaned_raw, flags=re.IGNORECASE
            ).strip()

        for m in _CAPACITY_RE.finditer(cleaned_raw):
            num_str = m.group(1)
            unit_str = m.group(2)
            try:
                num = float(num_str)
            except ValueError:
                continue

            unit_lower = unit_str.lower().rstrip()
            gb_val = _to_gb(num, unit_str)

            if "t" in unit_lower:
                if int(num) not in _VALID_STORAGE_TB:
                    continue
            else:
                if int(gb_val) not in _VALID_STORAGE_GB:
                    continue

            suffix = cleaned_raw[m.end():]
            drive_type = _classify_drive_type(suffix)
            cap_str = _format_capacity(num, unit_str)
            found_parts.append((gb_val, cap_str, drive_type, num))

    if not found_parts:
        return None

    # ---- Phase 3: deduplicate and format ------------------------------------
    # Remove duplicate (capacity, drive_type) pairs, sort by GB value ascending
    seen: set[tuple[str, str]] = set()
    unique_parts: list[tuple[float, str, str]] = []
    for gb_val, cap_str, drive_type, _ in sorted(found_parts, key=lambda x: x[0]):
        key = (cap_str, drive_type)
        if key not in seen:
            seen.add(key)
            unique_parts.append((gb_val, cap_str, drive_type))

    # Format each storage component
    formatted = []
    for _, cap_str, drive_type in unique_parts:
        if drive_type == "SSD":
            formatted.append(f"{cap_str} SSD")
        elif drive_type == "NVMe SSD":
            formatted.append(f"{cap_str} NVMe SSD")
        elif drive_type == "HDD":
            formatted.append(f"{cap_str} HDD")
        elif drive_type == "eMMC":
            formatted.append(f"{cap_str} eMMC")
        else:
            formatted.append(f"{cap_str} {drive_type}")

    return " + ".join(formatted) if formatted else None


def normalize_storage_string(raw: str | None) -> str | None:
    """
    Post-process a raw/already-parsed storage string into clean notation.

    Handles messy strings like '512GBSSD', '1TBHDD', '1SSD', 'SSD'.
    Used as a last-resort cleanup pass.

    Examples
    --------
    >>> normalize_storage_string("512GBSSD")
    '512 GB SSD'
    >>> normalize_storage_string("1TBNVMESSD")
    '1 TB NVMe SSD'
    >>> normalize_storage_string("1SSD")
    None
    """
    if not raw or str(raw).lower() in ("none", "nan", ""):
        return None

    raw = str(raw).strip()
    parts = [p.strip() for p in re.split(r"\+", raw) if p.strip()]
    cleaned: list[str] = []

    for part in parts:
        m = re.match(
            r"^(\d+(?:\.\d+)?)\s*(GB|TB)\s*(SSD|NVME|NVMe|HDD|EMMC|eMMC|SATA|PCIE|SSHD|"
            r"SOLID[A-Z]*|FLASH[A-Z]*|HARD[A-Z\s]*)?$",
            part,
            re.IGNORECASE,
        )
        if m:
            num_str = m.group(1)
            unit = m.group(2).upper()
            raw_type = (m.group(3) or "").upper()
            try:
                n = float(num_str)
                num_str = str(int(n)) if n == int(n) else num_str
            except ValueError:
                pass

            if not raw_type or "SOLID" in raw_type or "FLASH" in raw_type:
                dtype = "SSD"
            elif "NVME" in raw_type or "PCIE" in raw_type:
                dtype = "NVMe SSD"
            elif "HARD" in raw_type or "SSHD" in raw_type:
                dtype = "HDD"
            elif "EMMC" in raw_type:
                dtype = "eMMC"
            else:
                dtype = "SSD"

            cleaned.append(f"{num_str} {unit} {dtype}")
        else:
            # Patterns like '1SSD', '2HDD', bare 'SSD' — skip (not a real spec)
            junk = re.match(r"^(\d+)?(SSD|HDD|EMMC)$", part, re.IGNORECASE)
            if not junk or not junk.group(1):
                continue

    return " + ".join(cleaned) if cleaned else None
