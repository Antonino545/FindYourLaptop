# Amazon Laptop Product Catalog Analysis

This project is based on the Amazon Laptop Product Catalog dataset, originally available at [Amazon Laptop Product Catalog on Hugging Face](https://huggingface.co/datasets/naga-jay/amazon-laptop-product-catalog/blob/main/README.md). To get started with **LaptopGeneratePrototype**, follow these instructions.

## Setup Instructions

### Step 1: Download the Dataset
Download the Amazon Laptop Product Catalog dataset, place it in the `data` folder, and rename it as `AmazonLaptopData.parquet`.

### Step 2: Install Required Packages
To ensure the environment has all the necessary dependencies, install the required packages as follows:

Using `pip`:
```bash
pip install -r requirements.txt
```

Using `conda`:
```bash
conda install --file requirements.txt
```

### Step 3: Run the Data Processing Scripts
Run the initial data cleaning and analysis scripts in the specified order:

1. **Laptop_Data_Cleaning.py**: This script cleans and prepares the raw data.
2. **Laptop_Data_Analysis.py**: This script performs the initial data analysis on the cleaned data to categorize the laptops.

Run each script from the command line:
```bash
python Laptop_Data_Cleaning.py
python Laptop_Data_Analysis.py
```

### Step 4: Generate Prototypes
After completing the data preparation steps, run the prototype generation script to generate laptop prototypes based on the processed data:
```bash
python Prototype_generation.py
```

---

