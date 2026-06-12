---
title: Find Your Laptop API
emoji: 💻
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# FindYourLaptop 💻✨

**FindYourLaptop** is an intelligent laptop recommendation system developed as a **Bachelor's Thesis project**. This application helps users discover the perfect laptop based on their specific needs and usage scenarios by leveraging **TCL (Typified Conceptual Logic)** for intelligent classification and a semantic search encoding component for semantic matching.

The project processes, standardizes, and analyzes laptop data from the **Amazon Laptop Product Catalog** dataset (originally available on [Hugging Face](https://huggingface.co/datasets/naga-jay/amazon-laptop-product-catalog)).

---

## 🎯 Project Overview

FindYourLaptop is a production-ready, full-stack application comprising:

1. **Production-Ready Data Pipeline**: A robust Python pipeline that extracts raw laptop data, normalizes specifications, cleans categories, drops incomplete listings, and saves clean Parquet datasets and vector embeddings.
2. **Intelligent Classification & Ontology**: Uses TCL logic to formally model laptop capabilities and map them to 8 primary/secondary use cases (Gaming, Workstation, Creative, Education, Everyday, Professional, Business/Office, Travel).
3. **Semantic Recommendation Engine**: A Flask API using SentenceTransformers semantic embeddings to enable natural language searches matched via vector similarity.
4. **Premium React Interface**: A modern, responsive web application supporting dynamic translations, interactive comparison grids, and floating helper layouts.

---

## 📁 Project Structure

```
FindYourLaptop/
├── Python/
│   ├── pipeline/            # End-to-end production data pipeline
│   │   ├── run_pipeline.py  # Pipeline entry point (combines extraction, cleaning, and ML scoring)
│   │   ├── standardize.py   # Normalized spec mapping (CPU/GPU/OS/RAM)
│   │   ├── categorize.py    # TCL rule engine scoring
│   │   └── parsers/         # Individual spec normalizers
│   ├── src/                 # TCL logic and consistency engines
│   │   ├── classifier/      # Reasoner scoring logic
│   │   ├── cocos/           # COCOS (Conceptual Components) generator
│   │   ├── prototype/       # Prototype definitions generator
│   │   └── onto/            # Ontology rules & checking
│   ├── webapp/              # Flask web server (app.py)
│   └── requirements.txt
├── React/
│   ├── src/
│   │   ├── components/      # Sleek Catppuccin-styled components
│   │   ├── context/         # Application state & Language context
│   │   ├── translations/    # Dynamic dictionary keys (IT, EN, ES, FR, DE)
│   │   └── utils/           # Shared spec formatters and API clients
│   └── package.json
├── data/                    # Unified data directories
│   ├── raw/                 # Downloaded source CSVs
│   ├── intermediate/        # SQLite databases (laptops.db)
│   ├── prototypes/          # Generated category prototypes (.json)
│   ├── cocos/               # Generated COCOS files (.json)
│   ├── LaptopDataCleanedCategory.parquet # Final clean laptop dataset
│   └── laptop_embeddings.npy # Generated vector embeddings for semantic search
└── README.md
```

---

## 🛠️ Setup & Execution Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- Git

### Step 1: Clone the Repository
```bash
git clone https://github.com/Antonino545/FindYourLaptop.git
cd FindYourLaptop
```

### Step 2: Run the Data Processing Pipeline
The data pipeline is fully automated and consolidates download, cleaning, standardization, category classification, prototype construction, embedding generation, and consistency checking in one command.

```bash
cd Python
pip install -r requirements.txt
python pipeline/run_pipeline.py
```

> [!NOTE]
> This command will:
> 1. Download raw catalog data to `data/raw/`.
> 2. Create and populate the SQL database in `data/intermediate/laptops.db`.
> 3. Standardize dimensions, CPU slugs, GPU categories, OS names, and RAM.
> 4. Classify laptops according to defined ontology rules.
> 5. Generate TCL prototypes, COCOS components, and check ontological consistency.
> 6. Export the final production-ready Parquet dataset (`data/LaptopDataCleanedCategory.parquet`) and vector embeddings (`data/laptop_embeddings.npy`).

---

### Step 3: Start the Backend API
Once the pipeline has completed, launch the Flask backend API:

```bash
cd webapp
python app.py
```
*The Flask server will launch on `http://127.0.0.1:5000` and load the semantic search embeddings.*

---

### Step 4: Run the React Web App
In a new terminal shell:

```bash
cd React
npm install
npm run dev
```
*Open `http://localhost:5173` to interact with the application.*

---

## 🚀 Premium Frontend Features

We have modernized the React application using elegant **Catppuccin** glassmorphism aesthetics and premium user flows:

- **AI Semantic Search Default**: Natural language search is now the default mode. Users write what they need (e.g., *"un pc da gaming leggero per viaggiare"*), and the AI Semantic Search retrieves relevant matching laptops.
- **Laptop Comparison Grid**: Users can check the **Compare** button on up to 3 cards. A **Floating comparison drawer** tracks selection and presents a side-by-side specifications matrix matching titles, screen sizes, weights, graphics cards, CPUs, and direct e-commerce links.
- **Dynamic Legal Translations**: The Terms of Service & Copyright modal has been fully refactored for responsive Tailwind flex layout, featuring dynamic dynamically-loaded translations supporting **Italian, English, Spanish, French, and German** on-the-fly.
- **Cookie Consent Banner**: A sleek floating cookie consent banner slides in from the bottom left on first visit, persisting user acceptance inside browser `localStorage`.

---

## 🎓 Academic Context

Developed as a Bachelor's Thesis, this project showcases:
- **Knowledge Representation**: Formal modeling of laptop hardware specifications and user requirements.
- **Logical Reasoning**: Application of TCL for intelligent recommenders.
- **Data Engineering**: Modern ETL pipelines converting noisy e-commerce catalogs into standardized Parquet tables.
- **Full-Stack Development**: Integration of sentence embeddings, Flask API proxies, and a premium React SPA interface.
