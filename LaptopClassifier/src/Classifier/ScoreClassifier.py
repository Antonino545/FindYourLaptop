from dataclasses import dataclass


@dataclass
class ScoreClassifier:
    HEAD_TYPICAL_WEIGHT = 0.2
    MODIFIER_TYPICAL_WEIGHT = 0.1
    HEAD_RIGID_WEIGHT = 0.5
    MODIFIER_RIGID_WEIGHT = 0.4
    CLASSIFICATION_THRESHOLD = 1.2
