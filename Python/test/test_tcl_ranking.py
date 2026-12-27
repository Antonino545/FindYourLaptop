"""Free-text queries must pick the right T^CL concept and be ranked by it."""
import os
import sys

import pandas as pd
import pytest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'Python'))

from webapp.semantic_search.intent_detection import detect_search_intents
from webapp.semantic_search.tcl_ranking import concept_for, tcl_scores


@pytest.mark.parametrize("query, concept", [
    ("gaming laptop that i can use in office", "Gaming_Office"),
    ("office laptop for some light gaming", "Office_Gaming"),  # first one is the head
    ("portatile gaming per studiare", "Gaming_Education"),
    ("portatile per lavoro d'ufficio", "Office"),
    ("lightweight laptop", "Travel"),
    ("laptop", None),
])
def test_concept(query, concept):
    assert concept_for(detect_search_intents(query), query) == concept


def test_scores_follow_the_catalogue():
    df = pd.read_parquet(os.path.join(ROOT, 'data', 'LaptopDataCleanedCategory.parquet'))
    scores = tcl_scores('Gaming_Office', df)
    assert len(scores) and scores.between(0, 100).all()
    # Gaming rigidly requires a dedicated GPU
    assert df.loc[scores.index, 'DedicatedGPU'].all()
    assert tcl_scores('Gaming_Office', df) is scores


def test_missing_concept_does_not_break_search():
    assert tcl_scores('Nope_Nope', pd.DataFrame()).empty
