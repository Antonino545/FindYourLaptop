from dataclasses import dataclass


@dataclass
class ScoreClassifier:
    HEAD_TYPICAL_WEIGHT = 0.3
    MODIFIER_TYPICAL_WEIGHT = 0.2
    HEAD_RIGID_WEIGHT = 0.5
    MODIFIER_RIGID_WEIGHT = 0.4
    CLASSIFICATION_THRESHOLD = 0.5
