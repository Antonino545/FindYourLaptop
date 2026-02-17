# FindYourLaptop

**FindYourLaptop** is an intelligent laptop recommendation system developed as a **Bachelor's Thesis project**. This application helps users discover the perfect laptop based on their specific needs and usage scenarios by leveraging **TCL (Typified Conceptual Logic)** for intelligent classification and recommendation.

The project processes and analyzes laptop data from the **Amazon Laptop Product Catalog** dataset, originally available at [Amazon Laptop Product Catalog on Hugging Face](https://huggingface.co/datasets/naga-jay/amazon-laptop-product-catalog/blob/main/README.md).

---

## 🎯 Project Overview

### What Does This Application Do?

FindYourLaptop is a full-stack web application that:

1. **Collects & Processes Data**: Downloads and cleans laptop specifications from Amazon's catalog
2. **Intelligent Classification**: Uses TCL logic to categorize laptops based on use cases (Gaming, Professional, Creative, Education, Office, Travel, Workstation, Everyday)
3. **Smart Recommendations**: Matches user requirements with the most suitable laptops using a sophisticated scoring system
4. **Interactive Interface**: Provides a modern React-based frontend for users to explore and compare laptops

### Architecture

The application consists of three main components:

#### 1. **Data Processing Pipeline** (Python/Jupyter Notebooks)
- **AmazonCleaning.ipynb**: Downloads raw laptop data and performs comprehensive data cleaning
  - Normalizes specifications (CPU, GPU, RAM, Storage, Screen Size, etc.)
  - Extracts features from product titles and descriptions
  - Converts units to standard formats
  - Stores cleaned data in SQLite database
  
- **Category.ipynb**: Analyzes and categorizes laptops based on their specifications
  - Assigns use-case categories using machine learning and rule-based approaches
  - Generates classification scores for each laptop

#### 2. **Backend API** (Python/Flask)
- **Flask Web Server** (`Python/webapp/app.py`):
  - RESTful API endpoints for laptop recommendations
  - Serves the classification logic to the frontend
  - Handles COCOS (Conceptual Components) matching
  
- **Classification Engine** (`Python/src/classifier/`):
  - Implements TCL-based reasoning for laptop recommendations
  - Scores laptops based on user requirements
  - Filters and ranks results based on specification thresholds

#### 3. **Frontend Interface** (React/TypeScript)
- Modern, responsive UI built with React, TypeScript, and Tailwind CSS
- Interactive forms to capture user requirements
- Dynamic laptop comparison and filtering
- Real-time search and recommendation results

### What is TCL (Typified Conceptual Logic)?

TCL is a formal logic framework used to represent and reason about conceptual knowledge. In this project, TCL is applied to:

- **Define Prototypes**: Create formal definitions of laptop categories (e.g., "Gaming Laptop" requires high-performance GPU, fast CPU, etc.)
- **Create COCOS (Conceptual Components)**: Represent user requirements as formal conceptual structures
- **Logical Reasoning**: Match user needs with laptop specifications through formal logical inference
- **Consistency Checking**: Ensure recommendations are logically consistent with defined rules and constraints

---

## 🛠️ Setup Instructions

### Prerequisites

- Python 3.8 or higher
- Node.js 16+ and npm
- Git
- Jupyter Notebook (for running data processing notebooks)

### Step 1: Clone the Repository

```bash
git clone https://github.com/Antonino545/FindYourLaptop.git
cd FindYourLaptop
```

---

### Step 2: Backend Setup

#### Install Python Dependencies

```bash
cd Python
pip install -r requirements.txt
```

---

## 📋 Data Processing Pipeline (Step-by-Step)

### ⚠️ Important: Follow This Exact Order!

The data processing pipeline **must be executed in the following order**. Each step depends on the output of the previous step.

---

### Step 1️⃣: Amazon Data Cleaning

**File**: `Python/notebooks/AmazonCleaning.ipynb`

**What it does**:
- Downloads the raw Amazon laptop dataset from Hugging Face
- Performs initial data cleaning and normalization
- Creates a SQLite database (`data/laptops.db`) with the raw cleaned data

**Output Structure** (SQLite `laptops` table):
```
Columns:
- index (Integer): Unique identifier
- Title (Text): Product title
- Brand (Text): Laptop manufacturer
- Price (Float): Product price
- ScreenSize (Float): Display size in inches
- Resolution (Text): Screen resolution (e.g., "1920x1080")
- CPU (Text): Processor name (raw, not yet standardized)
- RAM (Text): RAM capacity (raw format, may include units like GB)
- GPU (Text): Graphics card (raw format)
- Storage (Text): Storage capacity (raw format, various units)
- OS (Text): Operating system (raw format)
- Length, Width, Height (Float): Physical dimensions
- ItemWeight (Float): Laptop weight
- ... (other metadata fields)
```

**Run the notebook**:
1. Open Jupyter Notebook
2. Navigate to `Python/notebooks/AmazonCleaning.ipynb`
3. Execute all cells to create `data/laptops.db`

---

### Step 2️⃣: Standardize Laptop Specifications

**File**: `Python/notebooks/StandardizeLaptopSpecs.ipynb`

**What it does**:
- Standardizes all laptop specifications to consistent formats
- Normalizes CPU names (e.g., "Intel Core i7 11th Gen" → "i7")
- Converts storage to unified units (1000GB → 1TB)
- Standardizes OS names (e.g., "Windows 10 Pro" → "windows-10-pro")
- Converts RAM to GB format
- Categorizes physical dimensions (Length, Width, Height) as qualitative values
- Categorizes weight into weight classes

**Expected Input** (from Step 1):
```
SQLite database with raw specifications:
- CPU: "Intel Core i7-11700H", "AMD Ryzen 5 5600H", etc.
- Storage: "512GB SSD", "256 GB", "1TB", etc.
- RAM: "8 GB", "16GB", etc.
- OS: "Windows 10 Pro", "Windows 11", "macOS", etc.
```

**Output Structure** (Updated SQLite `laptops` table):
```
Standardized Columns:
- CPU (Text): Normalized to format like "i7", "i5", "ryzen-5", "snapdragon-x-plus", etc.
- Storage (Text): Standardized format "512gb", "1tb", "2tb", etc.
- RAM (Integer): Numeric value in GB (e.g., 8, 16, 32)
- GPU (Text): Normalized names with "integrated" flag for integrated GPUs
- DedicatedGPU (Boolean): Whether GPU is dedicated or integrated
- OS (Text): Standardized format "windows-10", "windows-11-pro", "mac-os", "linux-ubuntu", etc.
- Length, Width, Height (Text): Categorical values ("Compact", "Standard", "Large", etc.)
- ItemWeight (Text): Categorical values ("Light", "Medium", "Heavy", "Very-Heavy")
- LaptopMeasurements (Text): Combined dimensions (e.g., "35x25x2")
- Resolution (Text): Cleaned format (e.g., "1920x1080")
```

**Run the notebook**:
1. Open Jupyter Notebook
2. Navigate to `Python/notebooks/StandardizeLaptopSpecs.ipynb`
3. Execute all cells to update `data/laptops.db` with standardized data

---

### Step 3️⃣: Category Classification

**File**: `Python/notebooks/Category.ipynb`

**What it does**:
- Analyzes standardized laptop specifications
- Assigns each laptop to one or more category prototypes:
  - Gaming
  - Professional/Workstation
  - Creative (Video/Photo Editing)
  - Office/Business
  - Education
  - Travel/Ultrabook
  - Everyday Use
  - Server/High-End Workstation
- Generates classification scores for each category
- Stores category metadata for later use

**Expected Input** (from Step 2):
```
SQLite database with standardized specifications:
- Normalized CPU, RAM, GPU, Storage, OS, etc.
```

**Output**:
- Updated SQLite database with category assignments
- Classification scores stored in the database
- Metadata for prototype generation in next steps

**Run the notebook**:
1. Open Jupyter Notebook
2. Navigate to `Python/notebooks/Category.ipynb`
3. Execute all cells

---

### Step 4️⃣: Generate Prototypes

**File**: `Python/src/prototype/LaptopGenerateCategoryPrototype.py`

**What it does**:
- Generates formal TCL prototypes for each laptop category
- Creates conceptual definitions of what makes a "Gaming Laptop", "Professional Laptop", etc.
- Prototypes are based on the standardized specifications and category assignments from Step 3
- Stores prototype definitions for use in COCOS matching

**Run the script**:
```bash
python Python/src/prototype/LaptopGenerateCategoryPrototype.py
```

**Output**:
- Prototype files in `data/prototypes/` directory
- Formal definitions of each category in TCL format

---

### Step 5️⃣: Generate COCOS and Check Consistency

**File**: `Python/src/cocos/LaptopCheckConsistency.py`

**What it does**:
- Generates COCOS (Conceptual Components) for each laptop
- Creates formal conceptual representations of laptop specifications
- Validates consistency between laptop specifications and category prototypes
- Ensures logical correctness of the classification system
- Generates COCOS files for use by the classification engine

**Run the script**:
```bash
python Python/src/cocos/LaptopCheckConsistency.py
```

**Output**:
- COCOS files in `data/cocos/` directory
- Consistency validation report
- Ready-to-use conceptual components for the recommendation engine

---

## 🚀 Running the Application

### Run the Flask Backend

Once all data processing steps are complete:

```bash
cd Python/webapp
python app.py
```

The API will be available at `http://127.0.0.1:5000`

This backend:
- Loads the COCOS and prototypes generated in previous steps
- Provides REST API endpoints for laptop recommendations
- Implements the TCL-based matching algorithm
- Communicates with the React frontend

---

### Run the Frontend

In a new terminal:

```bash
cd React
npm install  # (only needed first time)
npm run dev
```

The frontend will be available at `http://localhost:5173`

---

## 📊 Complete Data Flow

```
Step 1: AmazonCleaning.ipynb
   ↓ (Raw data → SQLite database)
   
Step 2: StandardizeLaptopSpecs.ipynb
   ↓ (Standardize specs → Updated database)
   
Step 3: Category.ipynb
   ↓ (Categorize laptops → Add classifications)
   
Step 4: LaptopGenerateCategoryPrototype.py
   ↓ (Generate prototypes → Prototype files)
   
Step 5: LaptopCheckConsistency.py
   ↓ (Generate COCOS → COCOS files)
   
Step 6: Flask Backend (app.py)
   ↓ (Load prototypes/COCOS → API endpoints)
   
Step 7: React Frontend (npm run dev)
   ↓ (Display UI → User recommendations)
```

---

## ⚠️ Demonstration Mode

This application is developed as a **Bachelor's Thesis project** for demonstrating and validating TCL-based recommendation systems. The frontend interface is provided **for demonstration purposes** to showcase:

- How the recommendation engine works
- The quality of classifications generated by the TCL logic
- The user experience of a laptop recommendation system
- Integration between the backend classification engine and a modern web interface

The core academic contribution is in the **data processing pipeline** and **TCL-based classification logic**, not in the frontend UI itself.

---

## 🎓 Academic Context

This project was developed as a Bachelor's Thesis, demonstrating:

- **Knowledge Representation**: Formal modeling of laptop specifications and user requirements
- **Logical Reasoning**: Application of TCL for intelligent recommendation systems
- **Data Engineering**: ETL pipeline for real-world e-commerce data
- **Full-Stack Development**: Integration of ML, backend API, and modern frontend
- **Software Engineering**: Modular architecture, clean code, and comprehensive documentation

---

## 🚀 Features

- ✅ Intelligent laptop classification using TCL logic
- ✅ Multi-criteria recommendation engine
- ✅ Support for 8 different use-case categories
- ✅ Comprehensive data cleaning and normalization
- ✅ RESTful API for flexible integration
- ✅ Modern, responsive React frontend
- ✅ SQLite database for efficient data storage
- ✅ Extensible architecture for adding new features

---

## 📁 Project Structure

```
FindYourLaptop/
├── Python/
│   ├── notebooks/          # Jupyter notebooks for data processing
│   │   ├── AmazonCleaning.ipynb
│   │   ├── Category.ipynb
│   │   └── Lib.py          # Utility functions
│   ├── src/
│   │   ├── classifier/     # TCL classification engine
│   │   ├── cocos/          # COCOS generation and consistency checking
│   │   ├── prototype/      # Prototype definitions
│   │   └── onto/           # Ontology definitions
│   ├── webapp/             # Flask API server
│   │   └── app.py
│   └── requirements.txt
├── React/
│   ├── src/
│   │   ├── components/     # React UI components
│   │   ├── context/        # State management
│   │   └── utils/          # Frontend utilities
│   └── package.json
├── data/
│   ├── raw/               # Raw datasets
│   ├── cocos/             # Generated COCOS files
│   ├── prototypes/        # Category prototypes
│   └── laptops.db         # SQLite database
└── Readme.md
```

---

## 🤝 Contributing

This project was developed as an academic thesis. If you'd like to contribute or build upon this work, please feel free to fork the repository and submit pull requests.

---

## 📝 License

This project is available for academic and educational purposes.

---

## 🙏 Acknowledgments

- Amazon Laptop Product Catalog dataset (Hugging Face)
- TCL (Typified Conceptual Logic) framework
- Open-source libraries and tools used throughout the project
