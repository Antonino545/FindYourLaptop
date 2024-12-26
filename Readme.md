# Amazon Laptop Product Catalog Analysis

This project is based on the Amazon Laptop Product Catalog dataset, originally available
at [Amazon Laptop Product Catalog on Hugging Face](https://huggingface.co/datasets/naga-jay/amazon-laptop-product-catalog/blob/main/README.md).
To get started with **LaptopGeneratePrototype**, follow these instructions.

## Setup Instructions

### Step 1: Download the Dataset

Download the Amazon Laptop Product Catalog dataset, place it in the `data` folder, and rename it as
`AmazonLaptopData.parquet`.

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
3. **Laptop_Data_category.py**: This script analyzes and categorizes the cleaned laptop data.

### Step 4: Create the Laptop Catalog Prototype

Run the following script to create the Laptop Catalog Prototype:

```bash
python LaptopClassifier/src/prototype/LaptopCatalogPrototype.py
```

### Step 5 for create Cocos and Check consistency .

Run the following script to create the Cocos and Check consistency :

```bash
python LaptopClassifier/src/Cocos/LaptopCheckConsistency.py
```

### STEP 6: Run the 2 Classification Models

Run the following script to create the Classification Models:

```bash
python LaptopClassifier/src/Classifier/ClassifiedHighScore.py
python LaptopClassifier/src/Classifier/ThresholdBasedClassifier.py
```

### STEP 7: For the visualization of the data use the Flask API

Go on the link https://antonino545.eu.pythonanywhere.com/ to see the visualization of the data.
or use the following command to run the Flask API:

```bash
python FlaskClassifierApp/app.py
```