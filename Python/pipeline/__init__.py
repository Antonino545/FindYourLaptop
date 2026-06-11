# pipeline/__init__.py
"""
FindYourLaptop — Data Pipeline
================================

Run the full pipeline with:
    python pipeline/run_pipeline.py [options]

Available stages
----------------
    stores/        Store-specific ingestors (one file per source)
    parsers/       Field-level parsers (CPU, GPU, RAM, Storage, OS)
    standardize.py Universal standardizer — reads DB, runs parsers, writes Parquet
    categorize.py  Category assignment rules
    run_pipeline.py Full orchestrator with CLI
"""
