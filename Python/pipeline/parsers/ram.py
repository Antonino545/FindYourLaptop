"""
pipeline/parsers/ram.py
-----------------------
Parse and validate RAM capacity values.

Public API
----------
    parse_ram(raw_ram) -> int
        Returns RAM in GB as an integer. Returns 0 if the value is missing,
        unparseable, or outside the set of physically plausible laptop RAM sizes.
"""

import re
import pandas as pd

# All sizes that a laptop can legitimately ship with (in GB).
_VALID_RAM_SIZES: frozenset[int] = frozenset(
    {1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 32, 36, 40, 48, 64, 96, 128}
)


_TITLE_RAM = r"\b(\d{1,3}\s*GB)\s*(?:LPDDR|DDR|RAM\b|Memory\b)"


def parse_ram_vectorized(series: pd.Series, title_series: pd.Series | None = None) -> pd.Series:
    """
    Vectorized version of parse_ram. Rows whose field gives no valid size
    ("DDR5", empty) fall back to the size stated in the title.
    """
    if title_series is not None:
        ram = parse_ram_vectorized(series)
        stated = title_series.astype(str).str.extract(_TITLE_RAM, flags=re.IGNORECASE, expand=False)
        return ram.where(ram > 0, parse_ram_vectorized(stated))

    s = series.astype(str).str.strip().str.lower()

    # Extract value and unit
    extracted = s.str.extract(r"(\d+(?:\.\d+)?)\s*(gb|mb|kb)?", expand=True)

    values = pd.to_numeric(extracted[0], errors='coerce').fillna(0.0)
    units = extracted[1].str.upper().fillna("GB")

    multipliers = {"GB": 1.0, "MB": 1/1024, "KB": 1/(1024*1024)}
    m_series = units.map(multipliers).fillna(1.0)
    gb_values = (values * m_series).round().astype(int)

    mask = gb_values.isin(_VALID_RAM_SIZES)
    return gb_values.where(mask, 0)

def parse_ram(raw_ram) -> int:

    """
    Convert a raw RAM string/number to an integer number of GB.

    Examples
    --------
    >>> parse_ram("16 GB")
    16
    >>> parse_ram("16384 MB")
    16
    >>> parse_ram("512")   # GPU VRAM leaking in — invalid, returns 0
    0
    >>> parse_ram(None)
    0
    """
    if raw_ram is None:
        return 0

    text = str(raw_ram).strip()
    if text.lower() in ("", "nan", "none", "n/a"):
        return 0

    # Extract first numeric value and optional unit
    m = re.search(r"(\d+(?:\.\d+)?)\s*(GB|MB|KB)?", text, re.IGNORECASE)
    if not m:
        return 0

    value = float(m.group(1))
    unit = (m.group(2) or "GB").upper()

    if unit == "MB":
        value = value / 1024
    elif unit == "KB":
        value = value / (1024 * 1024)
    # GB or no unit → keep as-is

    gb = int(round(value))

    # Reject values that are not plausible laptop RAM sizes
    return gb if gb in _VALID_RAM_SIZES else 0
