"""
pipeline/tcl.py
---------------
T^CL stage: category prototypes → COCOS combinations → HermiT consistency.

Reads the final parquet (never modifies it) and writes the JSON files the web
app needs for category search:
    data/prototypes/<Category>.json
    data/cocos/<Head>_<Modifier>.json
"""

import shutil
import tempfile
from pathlib import Path

import pandas as pd


def run_tcl(parquet_path: Path, data_dir: Path) -> None:
    """
    Regenerate prototypes and COCOS files in *data_dir*.

    Files are built in a temporary directory and published only once every
    combination has been checked, so a failure leaves the previous ones intact.
    """
    from src.cocos.CocosGenerator import process_prototypes
    from src.cocos.LaptopCheckConsistency import checkJava, process_all_cocos_files
    from src.prototype import Conf
    from src.prototype.LaptopGenerateCategoryPrototype import generate_all_prototypes

    if not checkJava():
        raise RuntimeError("The T^CL stage needs Java to run the HermiT reasoner.")

    with tempfile.TemporaryDirectory(prefix="tcl_") as tmp:
        prototypes, cocos = Path(tmp) / "prototypes", Path(tmp) / "cocos"

        generate_all_prototypes(pd.read_parquet(parquet_path), Conf.CATEGORIES, str(prototypes))
        process_prototypes(str(prototypes), str(cocos))
        failed = process_all_cocos_files(str(cocos))
        if failed:
            raise RuntimeError(f"T^CL consistency check failed for: {', '.join(failed)}")

        for source in (prototypes, cocos):
            target = Path(data_dir) / source.name
            target.mkdir(parents=True, exist_ok=True)
            for old in target.glob("*.json"):
                old.unlink()
            for new in source.glob("*.json"):
                shutil.copy(new, target / new.name)
