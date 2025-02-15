from dataclasses import dataclass


@dataclass
class ScoreClassifier:
    HEAD_TYPICAL_WEIGHT = 0.25
    MODIFIER_TYPICAL_WEIGHT = 0.2
    HEAD_RIGID_WEIGHT = 0.2
    MODIFIER_RIGID_WEIGHT = 0.1
    CLASSIFICATION_THRESHOLD = 0.7
    CLASSIFICATION_HEAD_THRESHOLD = 0.4
    CLASSIFICATION_MODIFIER_THRESHOLD = 0.3
# Total colum are 14
# 1) DiskCapacity
# 2) CPU
# 3) GPU
# 4) OS
# 5) ItemWeight
# 6) Resolution
# 7) RAM
# 8) Length
# 9) Width
# 10) Height
# 11) DedicatedGPU
# 12) ScreenSize
# 13) Touchscreen
# 14) Convertable
# for beging accetable
