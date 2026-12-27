MIN_SCORE = 0.6
MAX_SCORE = 0.9
OUTPUT_PATH = "../../../data/prototypes/"
INPUT_PATH = "../../../data/LaptopDataCleanedCategory.parquet"
CATEGORIES = [
    'workstation', 'creative', 'travel', 'education',
    'gaming', 'everyday', 'professional', 'office'
]
LAPTOP_COLUMNS = [
    'Storage', 'CPU', 'GPU', 'OS', 'ItemWeight', 'Resolution',
    'RAM', 'Length', 'Width', 'Height', 'DedicatedGPU', 'ScreenSize',
    'Touchscreen', 'Convertible'
]
IGNORE_WORDS = [
    'os', 'gb', 'display', 'mojave', 'leopard', 'lion', 'sierra',
    'catalina', 'el', 'capitan', 'resolution', 'ssd', 'hdd', 'hd',
    'fhd', 'uhd', 'qhd', 'wqhd', 'hybrid', 'no', 'yes', 'pcie',
    'graphic', 'cpu', 'gma', '--', 'see-more', 'unknown', 'no-information',
    'unknown-gpu', 'mobilecpu', 'intelmobilecpu', '8032'
]

# Negative scoring rules configuration mapped by category and attribute.
# These will be applied during prototype generation (TF-IDF).
NEGATIVE_SCORING_RULES = {
    'gaming': {
        'CPU': [
            '-i3', '-r3', '-pentium', '-celeron', '-amd-a', '-athlon',
            '-intel-core-m', '-atom', '-mediatek', '-a4', '-a6', '-a8', 
            '-a9', '-a10', '-a12', '-intel-core-2-duo'
        ],
        'RAM': ['-1', '-2', '-3', '-4', '-5', '-6', '-7']
    },
    'workstation': {
        'CPU': [
            '-i3', '-r3', '-pentium', '-celeron', '-amd-a', '-athlon',
            '-intel-core-m', '-atom', '-mediatek', '-a4', '-a6', '-a8', 
            '-a9', '-a10', '-a12', '-intel-core-2-duo'
        ],
        'RAM': ['-1', '-2', '-3', '-4', '-5', '-6', '-7']
    },
    'entrylevel': {
        'CPU': [
            '-i7', '-r7', '-i9', '-r9', '-xeon', '-amd-epyc', '-amd-ryzen-threadripper'
        ]
    },
    'travel': {
        'ItemWeight': ['-Heavy', '-Very-Heavy']
    }
}

# Hardware capability tier keywords (used in ClassifiedThresholdBased.py for HCI)
HARDWARE_TIERS = {
    'CPU': {
        'T5': r'i9|ryzen-9|r9|iu9|m3-max|m2-max|m1-max|threadripper|xeon',
        'T4': r'i7|ryzen-7|r7|iu7|m3-pro|m2-pro|m1-pro',
        'T3': r'i5|ryzen-5|r5|iu5|m3|m2|m1',
        'T2': r'i3|ryzen-3|r3|iu3',
        'GEN_PENALTIES': {
            'intel_gen_older': r'i[3579]-[2345]\d{3}|i[3579]-\d{3}\b',
            'intel_gen7_6': r'i[3579]-[67]\d{3}',
            'intel_gen9_8': r'i[3579]-[89]\d{3}',
            'ryzen_old': r'ryzen-[3579]-[123]\d{3}|r[3579]-[123]\d{3}|ryzen\s*[3579]\s*[123]\d{3}'
        }
    },
    'GPU': {
        'high': r'rtx-4090|rtx-4080|rtx-3080|rtx-4070|rtx-3070',
        'mid': r'rtx-4060|rtx-3060|rtx-4050|rtx-3050|rtx-2060|gtx-1660',
        'entry': r'gtx-1650|gtx-1050|mx-',
        'GEN_PENALTIES': {
            'gtx_older': r'gtx-9|gtx-8|gtx-7|gtx-6|geforce-9|geforce-8|geforce-7',
            'gtx10': r'gtx-10',
            'gtx16': r'gtx-16',
            'rtx20': r'rtx-20'
        }
    },
    'Storage': {
        'high': r'2tb|4tb|512gb\+1tb|256gb\+1tb',
        'mid': r'1tb|512gb'
    },
    'CategoryKeywords': {
        'creative_cpu': ['i7', 'i9', 'H', 'HX', 'HK', 'Ryzen 7', 'Ryzen 9', 'r5', 'r9', 'r7'],
        'creative_gpu': ['Radeon Pro', 'Intel Arc', 'RTX', 'RX', 'GTX'],
        'travel_efficient_cpu': r'u-series|p-series|m1|m2|m3|snapdragon|celeron|pentium',
        'creative_high_res': r'3840|4k|3200|3000|2880|2560'
    }
}
