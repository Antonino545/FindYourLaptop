"""
pipeline/download.py
--------------------
Fetches the raw Amazon catalog from Hugging Face when it is not on disk.
"""

import os
from pathlib import Path

import pandas as pd

AMAZON_DATASET_URL = (
    "hf://datasets/naga-jay/amazon-laptop-product-catalog/data/full-00000-of-00001.parquet"
)


def ensure_amazon_csv(csv_path: Path, url: str = AMAZON_DATASET_URL) -> None:
    """Download the catalog to *csv_path* unless the file already exists."""
    if csv_path.exists():
        return

    print(f"[Download] {csv_path.name} not found, fetching {url} ...")
    df = pd.read_parquet(url)

    csv_path.parent.mkdir(parents=True, exist_ok=True)
    # Write to a side file first: an interrupted run must not leave a partial CSV
    # that the next run would take for a complete one.
    partial = csv_path.with_suffix(".partial")
    # Some titles contain lone surrogates that UTF-8 cannot encode; ingest strips them anyway.
    df.to_csv(partial, index=False, errors="replace")
    os.replace(partial, csv_path)
    print(f"[Download] Saved {len(df):,} records to {csv_path}")
