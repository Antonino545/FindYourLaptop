"""
T^CL ranking for free-text search.

The categories named in the query are turned into the same concept the category
search uses: one category gives its prototype, two give the COCOS combination,
where the one mentioned first is the head.
"""

import logging
import os

import pandas as pd

from src.classifier.ClassifiedThresholdBased import LaptopClassifier
from src.classifier.ScoreClassifier import ScoreClassifier

from .intent_detection import intent_position

logger = logging.getLogger(__name__)

_DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'data')

INTENT_TO_CATEGORY = {
    'gaming': 'Gaming',
    'workstation': 'Workstation',
    'creative': 'Creative',
    'study': 'Education',
    'office': 'Office',
    'professional': 'Professional',
    'portability': 'Travel',
    'media': 'Everyday',
    'everyday': 'Everyday',
}
# Usually a detail of the request ("light", "good display") and not its purpose,
# so they only count when there is room left.
_SECONDARY = {'portability', 'media', 'everyday'}

# Share of the final score that comes from T^CL.
TCL_WEIGHT = 0.35

_classifier = LaptopClassifier(ScoreClassifier())
_cache: dict = {}


def concept_for(intents: dict, query_lower: str):
    """Name of the T^CL concept for these intents, e.g. 'Gaming_Office', or None."""
    active = [i for i in INTENT_TO_CATEGORY if intents.get(i)]
    active.sort(key=lambda i: (i in _SECONDARY, intent_position(i, query_lower)))
    categories = list(dict.fromkeys(INTENT_TO_CATEGORY[i] for i in active))
    return '_'.join(categories[:2]) or None


def tcl_scores(concept: str, catalogue: pd.DataFrame) -> pd.Series:
    """
    T^CL score of every classified laptop, rescaled to 0-100 within the concept
    and indexed like *catalogue*. Laptops outside the concept are missing.
    """
    cached = _cache.get(concept)
    if cached and cached[0] is catalogue:
        return cached[1]

    folder = 'cocos' if '_' in concept else 'prototypes'
    path = os.path.join(_DATA_DIR, folder, f'{concept}.json')
    scores = pd.Series(dtype=float)
    if os.path.exists(path):
        result = _classifier.classify_single(path, concept, catalogue)
        if result.df is not None:
            raw = result.df['Score'].astype(float)
            spread = raw.max() - raw.min()
            scores = (raw - raw.min()) / spread * 100.0 if spread else raw * 0 + 100.0
    else:
        logger.warning("T^CL file missing, ranking by text only: %s", path)

    _cache[concept] = (catalogue, scores)
    return scores
