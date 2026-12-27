"""
T^CL core tests: the generated files the category search depends on, the
classifier results, and the HermiT reasoner itself.
"""
import itertools
import json
import os
import shutil
import sys
from pathlib import Path

import pandas as pd
import pytest

PYTHON_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PYTHON_DIR))

from src.classifier.ClassifiedThresholdBased import LaptopClassifier
from src.classifier.ScoreClassifier import ScoreClassifier
from src.cocos.CocosGenerator import process_prototypes
from src.onto.ManageOntology import ManageOntology
from src.prototype import Conf
from src.prototype.LaptopGenerateCategoryPrototype import generate_all_prototypes

DATA_DIR = PYTHON_DIR.parent / "data"
NAMES = sorted(c.capitalize() for c in Conf.CATEGORIES)
PAIRS = [f"{head}_{modifier}" for head, modifier in itertools.permutations(NAMES, 2)]

needs_java = pytest.mark.skipif(shutil.which("java") is None and not os.getenv("CI"), reason="HermiT needs Java")


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def laptops():
    return pd.read_parquet(DATA_DIR / "LaptopDataCleanedCategory.parquet")


def test_every_category_and_pair_has_a_file():
    assert sorted(p.stem for p in (DATA_DIR / "prototypes").glob("*.json")) == NAMES
    assert sorted(p.stem for p in (DATA_DIR / "cocos").glob("*.json")) == sorted(PAIRS)


def test_files_match_the_current_parquet(laptops, tmp_path):
    """Fails when the dataset changed but the T^CL stage was not re-run."""
    prototypes, cocos = tmp_path / "prototypes", tmp_path / "cocos"
    generate_all_prototypes(laptops, Conf.CATEGORIES, str(prototypes))
    process_prototypes(str(prototypes), str(cocos))

    hint = "outdated: run `python pipeline/run_pipeline.py --only-tcl`"
    for name in NAMES:
        assert load(DATA_DIR / "prototypes" / f"{name}.json") == load(prototypes / f"{name}.json"), hint
    for pair in PAIRS:
        published = load(DATA_DIR / "cocos" / f"{pair}.json")
        assert published.pop("consistency") is True
        assert len(published.pop("scene")) > 0
        assert published == load(cocos / f"{pair}.json"), hint


@pytest.mark.parametrize("name", NAMES + PAIRS)
def test_category_search_returns_laptops(name, laptops):
    folder = "cocos" if "_" in name else "prototypes"
    result = LaptopClassifier(ScoreClassifier()).classify_single(
        str(DATA_DIR / folder / f"{name}.json"), name, laptops)
    assert result.df is not None and not result.df.empty, result.error


def test_scene_drops_typical_properties_forbidden_by_a_rigid_one():
    """Gaming rigidly forbids i3, so Everyday's typical i3 must be switched off."""
    cocos = load(DATA_DIR / "cocos" / "Gaming_Everyday.json")
    i3 = [p for p in cocos["modifier_concept"]["typical_properties"]["CPU"] if p["attribute"].startswith("i3")]
    assert i3
    assert all(cocos["scene"][p["index"]] == "0" for p in i3)


@needs_java
@pytest.mark.parametrize("modifier_rigid, expected", [("RAM:-4", True), ("RAM:16", False), ("RAM:-8", False)])
def test_hermit_detects_contradictory_rigid_properties(modifier_rigid, expected):
    onto = ManageOntology([], [("RAM:8", True), (modifier_rigid, False)], [])
    assert onto.is_consistent() is expected
