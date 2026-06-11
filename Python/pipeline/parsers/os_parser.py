"""
pipeline/parsers/os_parser.py
------------------------------
Standardize operating system strings into a fixed set of slugs.

Public API
----------
    parse_os(raw_os, brand) -> str
        Returns one of: 'windows-11', 'windows-10', 'windows-8',
        'mac-os', 'chrome-os', 'linux', 'freedos', 'unknown-os'
"""


def parse_os(raw_os, brand: str = "") -> str:
    """
    Map a raw OS string to a canonical slug.

    Parameters
    ----------
    raw_os : any
        Raw OS value from the store listing (may be NaN / None / str).
    brand : str
        Laptop brand — used to infer macOS for Apple laptops with missing OS.

    Returns
    -------
    str
        Canonical OS slug.

    Examples
    --------
    >>> parse_os("Windows 11 Home", "Dell")
    'windows-11'
    >>> parse_os(None, "Apple")
    'mac-os'
    >>> parse_os("Chrome OS", "Acer")
    'chrome-os'
    """
    brand_lower = str(brand).lower() if brand else ""

    if raw_os is None or str(raw_os).lower() in ("nan", "none", "n/a", ""):
        return "mac-os" if "apple" in brand_lower else "unknown-os"

    s = str(raw_os).lower().replace("_", "-").replace(" ", "-")

    if "win" in s and ("11" in s or "eleven" in s):
        return "windows-11"
    if "win" in s and "10" in s:
        return "windows-10"
    if "win" in s and "8" in s:
        return "windows-8"
    if "win" in s and "7" in s:
        return "windows-7"
    if "mac" in s or "os-x" in s or "osx" in s or "macos" in s:
        # Only return mac-os if it's actually an Apple product
        return "mac-os" if "apple" in brand_lower or "mac" in s else "unknown-os"
    if "chrome" in s:
        return "chrome-os"
    if "linux" in s or "ubuntu" in s or "debian" in s or "fedora" in s:
        return "linux"
    if "dos" in s or "free" in s:
        return "freedos"

    # Brand-level fallback
    if "apple" in brand_lower:
        return "mac-os"

    return "unknown-os"
