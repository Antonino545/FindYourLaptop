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

#### Process the Data

Run the Jupyter notebooks in order:

1. **Data Cleaning** - Open and run `Python/notebooks/AmazonCleaning.ipynb`:
   - Downloads the Amazon laptop dataset
   - Cleans and normalizes all specifications
   - Creates SQLite database with cleaned data

2. **Category Classification** - Open and run `Python/notebooks/Category.ipynb`:
   - Analyzes laptop specifications
   - Assigns category classifications
   - Generates classification metadata

#### Generate Prototypes and COCOS

```bash
# Generate laptop category prototypes
python Python/src/prototype/LaptopCatalogPrototype.py

# Create COCOS and verify consistency
python Python/src/cocos/LaptopCheckConsistency.py
```

#### Run the Flask Backend

```bash
cd Python/webapp
python app.py
```

The API will be available at `http://127.0.0.1:5000`

---

### Step 3: Frontend Setup

#### Install Node Dependencies

```bash
cd React
npm install
```

#### Run the Development Server

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

#### Build for Production

```bash
npm run build
```

---

## 📊 Data Flow

1. **Raw Data** → Amazon Laptop Catalog (Hugging Face dataset)
2. **Data Cleaning** → Jupyter notebooks process and normalize specifications
3. **SQLite Database** → Cleaned laptop data stored locally
4. **Prototype Generation** → TCL prototypes for each laptop category
5. **COCOS Creation** → User requirements converted to conceptual components
6. **Classification** → TCL reasoning matches COCOS with prototypes
7. **Frontend** → React UI displays recommendations to users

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
