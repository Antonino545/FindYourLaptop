from dataclasses import dataclass


@dataclass
class ScoreClassifier:
    HEAD_TYPICAL_WEIGHT = 0.1
    MODIFIER_TYPICAL_WEIGHT = 0.1
    HEAD_RIGID_WEIGHT = 0.1
    MODIFIER_RIGID_WEIGHT = 0.1
    CLASSIFICATION_THRESHOLD = 0.8
    CLASSIFICATION_HEAD_THRESHOLD = 0.5
    CLASSIFICATION_MODIFIER_THRESHOLD = 0.3
# Total colum are 14
# 1) DiskCapacity
# 2) CPU
# 3) GPU
# 4) OS
# 5) ItemWeight
# 6) Resolution
# 7) RAM
# 8) Length inaffidabili
# 9) Width  inaffidabili
# 10) Height inaffidabili
# 11) DedicatedGPU
# 12) ScreenSize
# 13) Touchscreen
# 14) Convertable
