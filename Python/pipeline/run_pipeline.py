"""
pipeline/run_pipeline.py
-------------------------
Single entrypoint for the full data pipeline.

Stages
------
    1. Ingest   — store-specific cleaning → laptops.db
    2. Standardize — universal parsing + categorization → LaptopDataCleanedCategory.parquet
    3. Embeddings — vector generation → laptop_embeddings.npy  (optional)

Usage
-----
    # Full pipeline (default store: amazon)
    python pipeline/run_pipeline.py

    # Specific store
    python pipeline/run_pipeline.py --store amazon

    # Skip embedding regeneration (faster, useful when just testing cleaning)
    python pipeline/run_pipeline.py --skip-embeddings

    # Skip ingest (re-run standardize + embeddings on existing DB)
    python pipeline/run_pipeline.py --skip-ingest
"""

import argparse
import subprocess
import sys
import time
from pathlib import Path

# Project root is two levels up from this file (Python/pipeline/run_pipeline.py)
_PYTHON_DIR  = Path(__file__).resolve().parent.parent   # → Python/
_PROJECT_DIR = _PYTHON_DIR.parent                        # → FindYourLaptop/
_DATA_DIR    = _PROJECT_DIR / "data"
_RAW_DIR     = _DATA_DIR / "raw"

_DB_PATH      = _DATA_DIR / "intermediate" / "laptops.db"
_PARQUET_PATH = _DATA_DIR / "LaptopDataCleanedCategory.parquet"
_EMBED_PATH   = _DATA_DIR / "laptop_embeddings.npy"
_EMBED_SCRIPT = _PYTHON_DIR / "src" / "classifier" / "generate_embeddings.py"

# Map store name → (ingest function, source file)
_STORE_SOURCES: dict[str, Path] = {
    "amazon": _RAW_DIR / "AmazonLaptopData.csv",
    "without_store": _RAW_DIR / "laptops_specs_without_store.csv",
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _hline(char: str = "─", width: int = 60) -> None:
    print(char * width)


def _step(n: int, total: int, label: str) -> None:
    _hline()
    print(f"  Step {n}/{total} — {label}")
    _hline()


def _elapsed(start: float) -> str:
    s = time.time() - start
    m, sec = divmod(int(s), 60)
    return f"{m}m {sec}s" if m else f"{sec}s"


# ---------------------------------------------------------------------------
# Stage runners
# ---------------------------------------------------------------------------

def _run_ingest(store: str) -> None:
    """Import and run the store-specific ingestor."""
    if store == "all":
        for s in _STORE_SOURCES.keys():
            print(f"\n[Pipeline] Ingesting sub-store: {s}")
            _run_ingest(s)
        return

    source = _STORE_SOURCES.get(store)
    if source is None:
        print(f"[Error] Unknown store '{store}'. Available: {list(_STORE_SOURCES)}")
        sys.exit(1)
    if not source.exists():
        print(f"[Error] Source file not found: {source}")
        sys.exit(1)

    # Dynamic import so we don't import unused stores
    if store == "amazon":
        from pipeline.stores.amazon import ingest
    elif store == "without_store":
        from pipeline.stores.without_store import ingest
    else:
        print(f"[Error] No ingestor implemented for store '{store}'.")
        sys.exit(1)

    ingest(source, _DB_PATH)


def _run_standardize() -> None:
    from pipeline.standardize import standardize
    standardize(_DB_PATH, _PARQUET_PATH)


def _run_embeddings() -> None:
    if not _EMBED_SCRIPT.exists():
        print(f"[Embeddings] Script not found at {_EMBED_SCRIPT} — skipping.")
        return
    print(f"[Embeddings] Running {_EMBED_SCRIPT} ...")
    result = subprocess.run(
        [sys.executable, str(_EMBED_SCRIPT)],
        cwd=str(_PROJECT_DIR),
    )
    if result.returncode != 0:
        print("[Embeddings] Warning: embedding script exited with errors.")


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser(
        description="FindYourLaptop data pipeline",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )
    parser.add_argument(
        "--store",
        default="all",
        choices=["all"] + list(_STORE_SOURCES.keys()),
        help="Which store to ingest (default: all)",
    )
    parser.add_argument(
        "--skip-ingest",
        action="store_true",
        help="Skip the ingestion step (use existing DB)",
    )
    parser.add_argument(
        "--skip-embeddings",
        action="store_true",
        help="Skip embedding regeneration",
    )
    args = parser.parse_args()

    total_steps = 3 - args.skip_ingest - args.skip_embeddings
    step = 0
    overall_start = time.time()

    print()
    print("╔══════════════════════════════════════════════════════════╗")
    print("║         FindYourLaptop — Data Pipeline                  ║")
    print("╚══════════════════════════════════════════════════════════╝")
    print()

    if not args.skip_ingest:
        step += 1
        _step(step, total_steps, f"Ingest ({args.store})")
        t = time.time()
        _run_ingest(args.store)
        print(f"  ✓ Ingest complete in {_elapsed(t)}")
        print()

    step += 1
    _step(step, total_steps, "Standardize + Categorize")
    t = time.time()
    _run_standardize()
    print(f"  ✓ Standardize complete in {_elapsed(t)}")
    print()

    if not args.skip_embeddings:
        step += 1
        _step(step, total_steps, "Generate Embeddings")
        t = time.time()
        _run_embeddings()
        print(f"  ✓ Embeddings complete in {_elapsed(t)}")
        print()

    _hline("═")
    print(f"  Pipeline finished in {_elapsed(overall_start)}")
    print(f"  Database  : {_DB_PATH}")
    print(f"  Parquet   : {_PARQUET_PATH}")
    if not args.skip_embeddings:
        print(f"  Embeddings: {_EMBED_PATH}")
    _hline("═")
    print()


if __name__ == "__main__":
    # Ensure the Python/ directory is on sys.path so 'pipeline.*' imports work
    sys.path.insert(0, str(_PYTHON_DIR))
    main()
