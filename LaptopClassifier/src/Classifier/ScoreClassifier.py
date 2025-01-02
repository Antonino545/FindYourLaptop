from dataclasses import dataclass


@dataclass
class ScoreClassifier:
    HEAD_TYPICAL_WEIGHT = 0.2
    MODIFIER_TYPICAL_WEIGHT = 0.1
    HEAD_RIGID_WEIGHT = 0.25
    MODIFIER_RIGID_WEIGHT = 0.2
    CLASSIFICATION_THRESHOLD = 0.7
