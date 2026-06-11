"""
pipeline/parsers/gpu.py
------------------------
Extract GPU model name and VRAM from product title / raw GPU field.

Public API
----------
    parse_gpu(raw_gpu, title="") -> tuple[str, str | None]
        Returns (gpu_slug, vram_str) where:
          - gpu_slug  is a dash-separated lowercase key, e.g. "rtx-4060"
          - vram_str  is either "8GB" or None

    is_dedicated_gpu(gpu_slug) -> bool
        Returns True if the slug represents a discrete/dedicated GPU.
"""

import re


# ---------------------------------------------------------------------------
# VRAM whitelist per GPU family
# Keys are substrings matched against the GPU slug.
# Values are the only valid VRAM sizes (GB) for that family.
# ---------------------------------------------------------------------------
_VRAM_WHITELIST: dict[str, list[int]] = {
    "1050":  [2, 3, 4],
    "1060":  [3, 6],
    "1650":  [4],
    "1660":  [6],
    "2060":  [6, 12],
    "2070":  [8],
    "2080":  [8, 16],
    "3050":  [4, 6],
    "3060":  [6, 8, 12],
    "3070":  [8, 16],
    "3080":  [8, 12, 16],
    "3090":  [24],
    "4050":  [6],
    "4060":  [8],
    "4070":  [8, 12],
    "4080":  [12, 16],
    "4090":  [16, 24],
    "5070":  [12],
    "5080":  [16],
    "6600m": [8],
    "6700":  [10, 12],
    "6800":  [12, 16],
    "7600":  [8],
    "7700":  [12],
    "7800":  [16],
    "mx":    [2, 4],
    "arc":   [4, 6, 8, 12, 16],
}

# Markers that indicate a suffix describes system RAM, not VRAM
_RAM_SUFFIX_KEYWORDS = re.compile(
    r"\b(ram|memory|ddr\d?|lpddr\d?|system|soldered|dimm)\b",
    re.IGNORECASE,
)

# Marker strings that identify a dedicated GPU slug
_DEDICATED_MARKERS = frozenset(
    ["rtx", "gtx", "quadro", "rx", "radeon-rx", "radeon-pro", "vega",
     "arc", "geforce", "mx", "a2000", "a3000", "a4000", "a5000"]
)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _is_ram_context(after_text: str) -> bool:
    """Return True if the text right after a capacity value is RAM context."""
    head = re.sub(r"^[\s,\-|/()•+]+", "", after_text)[:20]
    return bool(_RAM_SUFFIX_KEYWORDS.search(head))


def _extract_vram(text: str, start: int, valid_sizes=(2, 4, 6, 8, 10, 12, 16, 24, 32, 48)) -> str | None:
    """
    Scan *text* starting at *start* for the first capacity value that:
      - matches a known VRAM size
      - is not followed by RAM-context keywords
    """
    window = text[start:start + 40]
    for m in re.finditer(
        r"\b(" + "|".join(str(s) for s in valid_sizes) + r")\s*(?:GB|G)\b",
        window,
        re.IGNORECASE,
    ):
        after = window[m.end():]
        if not _is_ram_context(after):
            return f"{m.group(1)}GB"
    return None


def _validate_vram(gpu_slug: str, vram_str: str | None) -> str | None:
    """
    Cross-check extracted VRAM against the GPU family whitelist.
    Returns None if the value is implausible for this GPU family.
    """
    if not vram_str:
        return None

    vram_num = int(re.search(r"\d+", vram_str).group())

    for family, valid in _VRAM_WHITELIST.items():
        if family in gpu_slug:
            return vram_str if vram_num in valid else None

    # Unknown family — only allow if it's a known discrete GPU
    dedicated_keywords = ["rtx", "gtx", "quadro", "rx-", "radeon-rx", "arc", "mx"]
    if any(k in gpu_slug for k in dedicated_keywords):
        return vram_str

    return None  # integrated / unknown — no VRAM


def _slugify(name: str) -> str:
    """Convert a human-readable GPU name to a lowercase dash-separated slug."""
    slug = name.lower()
    slug = slug.replace("geforce ", "").replace("nvidia ", "")
    slug = re.sub(r"[\s]+", "-", slug)
    slug = re.sub(r"[^a-z0-9\-]", "", slug)
    slug = re.sub(r"-+", "-", slug).strip("-")
    return slug


# ---------------------------------------------------------------------------
# GPU family detectors — each returns (gpu_name, end_pos) or None
# ---------------------------------------------------------------------------

def _detect_nvidia_geforce(text: str):
    """RTX / GTX / MX / GT series."""
    m = re.search(
        r"\b(RTX|GTX|MX|GT)\s*([a-zA-Z]?\d{3,4}(?:\s*Ti|\s*Super|\s*Mobile)?)\b",
        text,
        re.IGNORECASE,
    )
    if not m:
        return None, 0
    prefix = m.group(1).upper()
    model = m.group(2).strip()
    model = re.sub(r"\s*ti\b", " Ti", model, flags=re.IGNORECASE)
    model = re.sub(r"\s*super\b", " Super", model, flags=re.IGNORECASE)
    model = re.sub(r"\s*mobile\b", " Mobile", model, flags=re.IGNORECASE)
    return f"NVIDIA {prefix} {model.upper()}", m.end()


def _detect_nvidia_quadro(text: str):
    m = re.search(
        r"\bQuadro\s*([A-Z]?\d{3,4}(?:\s*Mobile)?)\b",
        text,
        re.IGNORECASE,
    )
    if not m:
        return None, 0
    model = m.group(1).strip().upper()
    model = re.sub(r"\s*MOBILE\b", " Mobile", model, flags=re.IGNORECASE)
    return f"NVIDIA Quadro {model}", m.end()


def _detect_nvidia_rtx_professional(text: str):
    """RTX A-series workstation (RTX A2000, RTX A4000, etc.)."""
    m = re.search(r"\bRTX\s*(A\d{3,4}(?:\s*Mobile)?)\b", text, re.IGNORECASE)
    if not m:
        return None, 0
    model = m.group(1).strip().upper()
    return f"NVIDIA RTX {model}", m.end()


def _detect_amd_radeon(text: str):
    m = re.search(
        r"\bRadeon\s*(RX|Pro|Vega)?\s*(\d{3,4}(?:\s*M|\s*XT|\s*S)?)\b",
        text,
        re.IGNORECASE,
    )
    if not m:
        return None, 0
    prefix = (m.group(1) or "").upper()
    model = m.group(2).strip().upper()
    name = f"AMD Radeon {prefix} {model}".replace("  ", " ").strip()
    return name, m.end()


def _detect_intel_arc(text: str):
    m = re.search(r"\bIntel\s*Arc\s*([A-Z]?\d{3}[a-zA-Z]*)\b", text, re.IGNORECASE)
    if not m:
        return None, 0
    return f"Intel Arc {m.group(1).upper()}", m.end()


def _detect_intel_integrated(text: str):
    m = re.search(
        r"\b(Iris\s*Xe\s*Graphics?|Iris\s*Plus\s*Graphics?|UHD\s*Graphics|Xe\s*Graphics?|HD\s*Graphics)\b",
        text,
        re.IGNORECASE,
    )
    if not m:
        return None, 0
    return f"Intel {m.group(1).strip().title()}", m.end()


def _detect_apple_gpu(text: str):
    m = re.search(r"\b(\d+-core\s*GPU)\b", text, re.IGNORECASE)
    if not m:
        return None, 0
    return f"Apple {m.group(1).title()}", m.end()


# Ordered — most specific first
_DETECTORS = [
    _detect_nvidia_rtx_professional,  # must precede geforce so RTX A2000 isn't misread
    _detect_nvidia_geforce,
    _detect_nvidia_quadro,
    _detect_amd_radeon,
    _detect_intel_arc,
    _detect_intel_integrated,
    _detect_apple_gpu,
]


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def parse_gpu(raw_gpu, title: str = "") -> tuple[str, str | None]:
    """
    Extract the GPU model and VRAM from a product listing.

    Parameters
    ----------
    raw_gpu : any
        Raw GPU field value from the store listing.
    title : str
        Product title — used as a secondary source.

    Returns
    -------
    (gpu_slug, vram_str)
        gpu_slug  — dash-separated lowercase key, e.g. "rtx-4060"
        vram_str  — e.g. "8GB", or None for integrated / unknown VRAM

    Examples
    --------
    >>> parse_gpu("NVIDIA GeForce RTX 4060 8GB", "")
    ('rtx-4060', '8GB')
    >>> parse_gpu("Intel UHD Graphics", "")
    ('integrated', None)
    >>> parse_gpu("NVIDIA Quadro T2000", "")
    ('quadro-t2000', None)
    """
    sources = [s for s in [str(title), str(raw_gpu)] if s and s.lower() not in ("nan", "none", "")]

    gpu_name: str | None = None
    vram: str | None = None

    for source in sources:
        for detector in _DETECTORS:
            name, end_pos = detector(source)
            if name:
                gpu_name = name
                vram = _extract_vram(source, end_pos)
                break
        if gpu_name:
            break

    # Raw fallback: scan raw_gpu for known keywords
    if not gpu_name and raw_gpu:
        raw_lower = str(raw_gpu).lower()
        if "rtx" in raw_lower or "gtx" in raw_lower:
            m = re.search(r"(rtx|gtx)[- ]?(\d{3,4})", raw_lower)
            if m:
                gpu_name = f"NVIDIA {m.group(1).upper()} {m.group(2)}"
        elif "quadro" in raw_lower:
            m = re.search(r"quadro[- ]?([a-z]?\d{3,4})", raw_lower)
            if m:
                gpu_name = f"NVIDIA Quadro {m.group(1).upper()}"
            else:
                gpu_name = "NVIDIA Quadro"
        elif "radeon" in raw_lower:
            gpu_name = "AMD Radeon Graphics"
        elif "iris" in raw_lower or "uhd" in raw_lower or "xe" in raw_lower:
            gpu_name = "Intel UHD Graphics"
        elif "apple" in raw_lower:
            gpu_name = "Apple GPU"

    if not gpu_name:
        return "integrated", None

    slug = _slugify(gpu_name)
    validated_vram = _validate_vram(slug, vram)

    # Integrated GPU → no VRAM
    if is_dedicated_gpu(slug):
        return slug, validated_vram
    return "integrated", None


def is_dedicated_gpu(gpu_slug: str) -> bool:
    """
    Return True if a GPU slug represents a discrete/dedicated GPU.

    Examples
    --------
    >>> is_dedicated_gpu("rtx-4060")
    True
    >>> is_dedicated_gpu("integrated")
    False
    """
    if not gpu_slug or gpu_slug == "integrated":
        return False
    return any(marker in gpu_slug for marker in _DEDICATED_MARKERS)


def format_gpu_for_display(gpu_slug: str, vram: str | None = None) -> str:
    """
    Convert a stored GPU slug back into a human-readable display name.
    Used by the webapp layer.

    Examples
    --------
    >>> format_gpu_for_display("rtx-4060", "8GB")
    'NVIDIA RTX 4060 8GB'
    >>> format_gpu_for_display("integrated")
    'Integrated Graphics'
    """
    if not gpu_slug or gpu_slug == "integrated":
        return "Integrated Graphics"

    name = gpu_slug.replace("-", " ").upper()
    # Re-add known brand prefixes
    if name.startswith("RTX") or name.startswith("GTX") or name.startswith("MX") or name.startswith("QUADRO"):
        name = "NVIDIA " + name
    elif name.startswith("RADEON") or name.startswith("RX"):
        name = "AMD " + name
    elif name.startswith("ARC"):
        name = "Intel " + name

    if vram:
        name = f"{name} {vram}"

    return name.strip()
