import os

import pandas as pd

csv_path = '../data/raw/AmazonLaptopData.csv'
if os.path.exists("../data/raw"):
    print("raw directory already exists.")
else:
    os.makedirs("../../data/raw")
    print("raw directory created.")
if os.path.exists(csv_path):
    print("File already exists, skipping download.")
    import pandas as pd

    laptop = pd.read_csv('../../data/raw/AmazonLaptopData.csv', low_memory=False)

else:
    print("Downloading the dataset...")
    laptop = pd.read_parquet("hf://datasets/naga-jay/amazon-laptop-product-catalog/data/full-00000-of-00001.parquet")
    laptop.to_csv(csv_path)

