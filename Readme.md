# FindYourLaptop

**FindYourLaptop** is a thesis project based on the **Amazon Laptop Product Catalog** dataset, originally available at [Amazon Laptop Product Catalog on Hugging Face](https://huggingface.co/datasets/naga-jay/amazon-laptop-product-catalog/blob/main/README.md).

The project leverages **TCL logic (Typified Conceptual Logic)** to structure and classify laptop data effectively.
To get started with **LaptopGeneratePrototype**, follow the instructions below.

---

## 🛠️ Setup Instructions

### Step 1: Clone the Repository

Clone the repository to your local machine:

```bash
git clone https://github.com/Antonino545/FindYourLaptop.git
```

---

### Step 2: Install Required Packages

Install all the required Python packages using:

```bash
pip install -r requirements.txt
```

---

### Step 3: Run the Data Processing Scripts

Execute the following scripts in order to prepare the dataset:

1. **Laptop\_Data\_Cleaning.py** – Downloads and cleans the laptop data from the Hugging Face dataset.
2. **Laptop\_Data\_category.py** – Analyzes and categorizes the cleaned data based on defined laptop features.

---

### Step 4: Create the Laptop Catalog Prototype

Generate the laptop catalog prototype using:

```bash
python LaptopClassifier/src/prototype/LaptopCatalogPrototype.py
```

---

### Step 5: Create Cocos and Check Consistency

This script generates **COCOS** (Conceptual Components) and verifies their logical consistency using TCL principles:

```bash
python LaptopClassifier/src/cocos/LaptopCheckConsistency.py
```

---

### Step 6: Run the Flask Application

To visualize the structured data and classification results:

```bash
cd LaptopClassifier/src/flask
python flask.py
```

Then open your browser and go to:

```
http://127.0.0.1:5000
```

---

Feel free to ask if you'd like to include a brief explanation of what **TCL logic** is or how it’s applied in the project.
