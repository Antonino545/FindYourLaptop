# pipeline/stores/__init__.py
"""
Store ingestors — one module per data source.

Each store module must implement a function with this signature:

    def ingest(source_path: str | Path, db_path: str | Path) -> int:
        ...

The function should write rows conforming to the standard DB schema
(see pipeline/stores/amazon.py for the reference implementation) and
return the number of records written.

Available stores
----------------
- amazon  →  pipeline.stores.amazon
"""
