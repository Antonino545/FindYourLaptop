MIN_SCORE = 0.6
MAX_SCORE = 0.9
OUTPUT_PATH = "../../Data/Prototypes/"
INPUT_PATH = "../../Data/LaptopDataCleanedCategory.parquet"
LAPTOP_COLUMNS = [
    'DiskCapacity', 'CPU', 'GPU', 'OS', 'ItemWeight', 'Resolution',
    'RAM', 'Length', 'Width', 'Height', 'DedicatedGPU', 'ScreenSize',
    'Touchscreen', 'Convertable'
]
IGNORE_WORDS = [
    'os', 'gb', 'display', 'mojave', 'leopard', 'lion', 'sierra',
    'catalina', 'el', 'capitan', 'resolution', 'ssd', 'hdd', 'hd',
    'fhd', 'uhd', 'qhd', 'wqhd', 'hybrid', 'no', 'yes', 'pcie',
    'graphic', 'cpu', 'gma', '--', 'see-more', 'unknown', 'no-information',
    'unknown-gpu', 'mobilecpu', 'intelmobilecpu', '8032'
]
