"""Intent keywords must match words, not pieces of other words."""
import os
import sys

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from webapp.semantic_search.intent_detection import detect_search_intents


@pytest.mark.parametrize("query, expected", [
    ("gaming laptop that i can use in office", {"gaming", "office"}),
    ("portatile gaming che posso usare in ufficio", {"gaming", "office"}),
    ("laptop for working and gaming", {"gaming", "office"}),
    ("gaming laptop for studying", {"gaming", "study"}),
    ("laptop for office work", {"office"}),        # lapTOP is not "top"
    ("laptop with good display", {"media"}),       # disPLAY is not "play"
    ("laptop for writing code", {"workstation"}),  # CODe is not "cod"
    ("pc per videogiochi", {"gaming"}),
    ("ultrabook", {"portability"}),
    ("144hz rtx4060 laptop", {"gaming"}),
    ("best laptop", {"power"}),
])
def test_intents(query, expected):
    assert {k for k, on in detect_search_intents(query).items() if on} == expected
