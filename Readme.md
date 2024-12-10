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


### Step 3: Run the Data Processing Scripts

Run the initial data cleaning and analysis scripts in the specified order:

1. **Extractdetails.py**: This script extracts the details of the laptops from the raw data.  
2. **Laptop_Data_Cleaning.py**: This script cleans the extracted laptop details.  
3. **Laptop_Data_Analysis.py**: This script analyzes and categorizes the cleaned laptop data.

### Step 4: Create the Laptop Catalog Prototype

Run the following script to create the Laptop Catalog Prototype:

```bash
python src/prototype/LaptopCatalogPrototype.py
```

### Step 5 for create Cocos of the Prototype 

Run the following script to create the Cocos of the Laptop Catalog Prototype:

```bash
python src/Cocos/CocosGenerator.py
```

### PER visulozzare un ontology

https://service.tib.eu/webvowl/