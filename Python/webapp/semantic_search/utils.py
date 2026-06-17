"""
utils.py
--------
Stateless helper functions and the shared query-embedding LRU cache.
"""

import re
import pandas as pd

# ---------------------------------------------------------------------------
# Embedding cache
# ---------------------------------------------------------------------------
_QUERY_EMBEDDING_CACHE: dict = {}
_MAX_CACHE_SIZE = 128


def get_cached_query_embedding(query: str, embedding_model):
    """Return a cached embedding or encode and store it (LRU eviction)."""
    if query in _QUERY_EMBEDDING_CACHE:
        return _QUERY_EMBEDDING_CACHE[query]

    if len(_QUERY_EMBEDDING_CACHE) >= _MAX_CACHE_SIZE:
        oldest_key = next(iter(_QUERY_EMBEDDING_CACHE))
        _QUERY_EMBEDDING_CACHE.pop(oldest_key)

    embedding = embedding_model.encode(query, convert_to_numpy=True)
    _QUERY_EMBEDDING_CACHE[query] = embedding
    return embedding


# ---------------------------------------------------------------------------
# DataFrame helpers
# ---------------------------------------------------------------------------

def safe_bool(series: pd.Series) -> pd.Series:
    """Safely converts string columns ('False', 'True') to booleans."""
    return series.astype(str).str.strip().str.lower().isin(['true', '1', 'yes', 't', 'y'])


# ---------------------------------------------------------------------------
# Query-level text helpers
# ---------------------------------------------------------------------------

def normalize_ui_tag(tag: str) -> str:
    """Lowercase, strip punctuation and normalise whitespace in a UI tag."""
    tag = str(tag).lower()
    tag = re.sub(r'[^\w\s&-]', ' ', tag)
    tag = tag.replace('-', ' ')
    tag = re.sub(r'\s+', ' ', tag).strip()
    return tag
