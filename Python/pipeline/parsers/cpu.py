"""
pipeline/parsers/cpu.py
------------------------
Parse raw CPU strings into compact lowercase slugs for storage,
and expand slugs back to display names for the UI.

Slug format (what gets stored in the DB / parquet):
    r5-3500u        AMD Ryzen 5 3500U
    i7-12700h       Intel Core i7-12700H
    iu7-165h        Intel Core Ultra 7 165H
    apple-m2-pro    Apple M2 Pro
    celeron-n4020   Intel Celeron N4020
    pentium-n5030   Intel Pentium N5030
    xeon-w11855m    Intel Xeon W-11855M
    athlon-3050u    AMD Athlon 3050U
    a6-9220e        AMD A6-9220e

The slug is what the cocos / prototype system reads. The prototype
generator splits slugs by spaces (there are none) so each slug is
one token. clean_word() in the prototype matches r\\d, i\\d etc
from the beginning of the slug — that's the canonical interface.

Public API
----------
    parse_cpu(raw_cpu, title="") -> str | None
        Returns a slug, or None if nothing can be determined.

    expand_cpu_for_display(slug) -> str
        Converts a stored slug back to a human-readable name for the UI.
"""

import re


# ---------------------------------------------------------------------------
# Slug builders — each returns a lowercase dash-separated string
# ---------------------------------------------------------------------------

def _slug(*parts) -> str:
    """Join non-empty parts with dashes, lowercase."""
    return "-".join(p.lower().strip("-") for p in parts if p).strip("-")


def _clean_input(text: str) -> str:
    """Normalize separators and strip noise."""
    t = text.lower().strip()
    t = re.sub(r"[\s/,]+", "-", t)        # spaces/slashes → dash
    t = re.sub(r"-{2,}", "-", t)           # collapse multiple dashes
    return t.strip("-")


# ---------------------------------------------------------------------------
# Strategy functions — return slug string or None
# ---------------------------------------------------------------------------

def _intel_core_ultra(s: str):
    """iu7-165h, intel-core-ultra-7-165h → iu7-165h"""
    m = re.match(
        r"(?:intel-core-ultra-?|iu)(\d)-?(\d{3,4}[a-z]*)",
        s,
    )
    if m:
        return f"iu{m.group(1)}-{m.group(2)}"
    return None


def _intel_core(s: str):
    """i7-12700h, intel-i5-1235u, core-i3-1115g4 → i7-12700h"""
    m = re.match(
        r"(?:intel-)?(?:core-)?i([3579])-?(\d{4,5}[a-z]*)",
        s,
    )
    if m:
        return f"i{m.group(1)}-{m.group(2)}"
    # Simple (no model number): i7, intel-i5
    m = re.match(r"^(?:intel-)?(?:core-)?i([3579])$", s)
    if m:
        return f"i{m.group(1)}"
    return None


def _amd_ryzen(s: str):
    """r7-5800h, ryzen-9-5900x, amd-ryzen-5-5600u → r5-5600u"""
    m = re.match(
        r"(?:amd-)?(?:ryzen-)?r?([3579])-?(\d{4,5}[a-z]*)",
        s,
    )
    if m:
        return f"r{m.group(1)}-{m.group(2)}"
    # Simple: r5, ryzen-7
    m = re.match(r"^(?:amd-)?(?:ryzen-)?r?([3579])$", s)
    if m:
        return f"r{m.group(1)}"
    return None


def _apple_m(s: str):
    """apple-m2-pro, m3-max, m1 → apple-m2-pro"""
    m = re.match(r"(?:apple-)?m(\d+)(?:-?(pro|max|ultra))?", s)
    if m:
        suffix = f"-{m.group(2)}" if m.group(2) else ""
        return f"apple-m{m.group(1)}{suffix}"
    return None


def _intel_xeon(s: str):
    """xeon-w11855m, intel-xeon-e5 → xeon-w11855m"""
    m = re.match(r"(?:intel-)?xeon-?([a-z]?\d+[a-z0-9]*)?", s)
    if m:
        model = m.group(1) or ""
        return f"xeon-{model}" if model else "xeon"
    return None


def _intel_celeron(s: str):
    """celeron-n4020, intel-celeron-j4125 → celeron-n4020"""
    m = re.match(r"(?:intel-)?celeron-?([a-z]?\d+[a-z0-9]*)?", s)
    if m:
        model = m.group(1) or ""
        return f"celeron-{model}" if model else "celeron"
    return None


def _intel_pentium(s: str):
    """pentium-silver-n5030, intel-pentium-gold → pentium-n5030"""
    m = re.match(r"(?:intel-)?pentium(?:-(?:silver|gold|silver-|gold-))?-?([a-z]?\d+[a-z0-9]*)?", s)
    if m:
        model = m.group(1) or ""
        return f"pentium-{model}" if model else "pentium"
    return None


def _amd_athlon(s: str):
    """athlon-3050u, amd-athlon-gold-3150u → athlon-3050u"""
    m = re.match(r"(?:amd-)?athlon(?:-(?:gold|silver))?-?(\d+[a-z]*)?", s)
    if m:
        model = m.group(1) or ""
        return f"athlon-{model}" if model else "athlon"
    return None


def _amd_a_series(s: str):
    """a6-9220e, amd-a10, a4 → a6-9220e"""
    m = re.match(r"(?:amd-)?a(\d{1,2})-?(\d{4,5}[a-z]*)?$", s)
    if m:
        model = f"-{m.group(2)}" if m.group(2) else ""
        return f"a{m.group(1)}{model}"
    return None


def _snapdragon(s: str):
    """snapdragon-8cx → snapdragon-8cx"""
    if "snapdragon" in s:
        return s  # already slug-friendly
    return None


# Ordered list — most specific first
_STRATEGIES = [
    _intel_core_ultra,
    _intel_core,
    _amd_ryzen,
    _apple_m,
    _intel_xeon,
    _intel_celeron,
    _intel_pentium,
    _amd_athlon,
    _amd_a_series,
    _snapdragon,
]


# ---------------------------------------------------------------------------
# Public: parse to slug
# ---------------------------------------------------------------------------

def parse_cpu(raw_cpu, title: str = "") -> str | None:
    """
    Parse a raw CPU value into a compact slug for storage.

    The slug is what gets written to the database / parquet and consumed
    by the cocos prototype system.

    Examples
    --------
    >>> parse_cpu("AMD Ryzen 5 3500U")
    'r5-3500u'
    >>> parse_cpu("Intel Core i7-12700H")
    'i7-12700h'
    >>> parse_cpu("Apple M2 Pro")
    'apple-m2-pro'
    >>> parse_cpu("Intel Celeron N4020")
    'celeron-n4020'
    """
    for source in [raw_cpu, title]:
        if not source or str(source).lower() in ("nan", "none", ""):
            continue
        cleaned = _clean_input(str(source))
        for strategy in _STRATEGIES:
            result = strategy(cleaned)
            if result:
                return result.lower()

    return None


# ---------------------------------------------------------------------------
# Public: expand slug → display name
# ---------------------------------------------------------------------------

def expand_cpu_for_display(slug: str) -> str:
    """
    Convert a stored CPU slug back to a human-readable display name.

    Used by the webapp layer (via webapp/Expanded.py adapter).

    Examples
    --------
    >>> expand_cpu_for_display("r5-3500u")
    'AMD Ryzen 5 3500U'
    >>> expand_cpu_for_display("i7-12700h")
    'Intel Core i7-12700H'
    >>> expand_cpu_for_display("apple-m2-pro")
    'Apple M2 Pro'
    >>> expand_cpu_for_display("celeron-n4020")
    'Intel Celeron N4020'
    """
    if not slug or str(slug).lower() in ("nan", "none", ""):
        return "Unknown CPU"

    s = str(slug).lower().strip()

    # Intel Core Ultra (iu7-165h)
    m = re.match(r"iu([3579])-?(\w+)", s)
    if m:
        return f"Intel Core Ultra {m.group(1)}-{m.group(2).upper()}"

    # Intel Core (i7-12700h)
    m = re.match(r"i([3579])-?(\w+)", s)
    if m:
        return f"Intel Core i{m.group(1)}-{m.group(2).upper()}"

    # Intel Core simple (i7)
    m = re.match(r"^i([3579])$", s)
    if m:
        return f"Intel Core i{m.group(1)}"

    # AMD Ryzen (r5-3500u)
    m = re.match(r"r([3579])-?(\w+)", s)
    if m:
        return f"AMD Ryzen {m.group(1)} {m.group(2).upper()}"

    # AMD Ryzen simple (r7)
    m = re.match(r"^r([3579])$", s)
    if m:
        return f"AMD Ryzen {m.group(1)}"

    # Apple M (apple-m2-pro)
    m = re.match(r"apple-m(\d+)(?:-(pro|max|ultra))?", s)
    if m:
        suffix = f" {m.group(2).title()}" if m.group(2) else ""
        return f"Apple M{m.group(1)}{suffix}"

    # Intel Xeon
    m = re.match(r"xeon-?(\w+)?", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"Intel Xeon {model}".strip()

    # Intel Celeron
    m = re.match(r"celeron-?(\w+)?", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"Intel Celeron {model}".strip()

    # Intel Pentium
    m = re.match(r"pentium-?(\w+)?", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"Intel Pentium {model}".strip()

    # AMD Athlon
    m = re.match(r"athlon-?(\w+)?", s)
    if m:
        model = m.group(1).upper() if m.group(1) else ""
        return f"AMD Athlon {model}".strip()

    # AMD A-series
    m = re.match(r"a(\d{1,2})-?(\w+)?", s)
    if m:
        model = f"-{m.group(2).upper()}" if m.group(2) else ""
        return f"AMD A{m.group(1)}{model}"

    # Fallback: prettify slug
    return slug.replace("-", " ").title()
