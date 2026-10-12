---
title: Find Your Laptop API
emoji: 💻
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# Find Your Laptop 💻🎓
**Academic Laptop Recommendation & Comparison Prototype**

[![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📌 Project Context & Academic Background

**Find Your Laptop** is an open-source, non-commercial academic prototype originally developed as part of a **2025 Bachelor's Degree Thesis in Computer Science** by Antonino Incorvaia.

The project demonstrates an end-to-end software engineering and data processing architecture designed to solve a common consumer problem: navigating hundreds of convoluted technical specifications to identify the most suitable laptop for a specific workload (computer science, 3D modeling, creative design, travel, or everyday use).

Following the thesis defense in 2025, the application was continuously evolved and refined with:
- A modernized **React 19 + TypeScript** Single Page Application featuring Catppuccin glassmorphism aesthetics.
- AI-assisted **multilingual semantic search** powered by SentenceTransformers.
- An interactive **specifications comparison matrix** with real-time hardware benchmarking.
- Comprehensive automated test coverage (101 Vitest unit & integration tests and Python validation suites).

> [!NOTE]
> **Academic Prototype Notice**: This is a non-commercial portfolio project. It contains **no affiliate links, no advertising trackers, and no commercial monetization**. Historical catalog prices and technical specifications are preserved for evaluation, benchmarking, and research purposes.

---

## 📊 Dataset & Limitations

The application uses exclusively the original academic dataset:

* **Source**: [Amazon Laptop Product Catalog](https://huggingface.co/datasets/naga-jay/amazon-laptop-product-catalog) on Hugging Face.
* **Coverage**: ~21,800 raw listings processed down to ~11,690 deduplicated, standardized, and ontologically verified laptops.
* **Temporal Scope**: The catalog is **updated to 2023**.
* **Archival Data Limitation**: Specifications and prices reflect historical catalog recordings from 2023. They are retained strictly for algorithmic benchmarking and educational demonstration, not for real-time commercial shopping.

---

## 🏛️ Architecture & System Design

```mermaid
flowchart TD
    subgraph Data Pipeline [Python Data Engineering Pipeline]
        RawData["Raw Amazon Catalog (2023)\n21,800+ Records"] --> Ingest["SQLite Staging\n(laptops.db)"]
        Ingest --> Normalize["Spec Normalizers\n(CPU, GPU, RAM, OS, Weight)"]
        Normalize --> TCL["TCL Ontology Engine\nCategorization & Consistency"]
        TCL --> Embeddings["SentenceTransformers\nOffline Embeddings (384-d)"]
        Embeddings --> Storage[("Parquet Catalog (11,690 Laptops)\n+ laptop_embeddings.npy")]
    end

    subgraph Backend [Flask REST API]
        Storage --> FlaskApp["Flask Server (app.py)"]
        FlaskApp --> SemanticSearch["Vector Cosine Similarity &\nWeighted Affinity Scorer"]
        FlaskApp --> FeedbackAPI["Feedback & Analytics API"]
    end

    subgraph Frontend [React 19 + TypeScript SPA]
        UserQuery["Natural Language Query\n(IT, EN, ES, FR, DE)"] --> Wizard["Guided Finder Wizard\nSemantic Tag Extraction"]
        Wizard --> APICall["REST API / Search"]
        FlaskApp -.-> APICall
        APICall --> Results["Results Grid & Affinity Scores"]
        Results --> Modal["Laptop Details Modal\n(Direct Archival Link)"]
        Results --> Compare["Comparison Matrix (up to 3 laptops)"]
    end
```

---

## ✨ Key Features

### 1. Multi-Criteria Semantic Recommendation
- **Natural Language Understanding**: Users describe requirements naturally (*"un portatile leggero per ingegneria informatica e machine learning"* or *"laptop for frequent travel with long battery"*).
- **SentenceTransformers Embeddings**: Query vectors are matched against precomputed 384-dimensional embeddings (`paraphrase-multilingual-MiniLM-L12-v2`) via cosine similarity.
- **Multilingual Support**: Fully localized in **Italian, English, Spanish, French, and German**.

### 2. Knowledge Representation & TCL Classification
- Uses **Typified Conceptual Logic (TCL)** and Conceptual Components (**COCOS**) to evaluate laptop fitness across 8 primary workload categories: *Gaming, Workstation, Creative Design, Education, Everyday, Professional, Business/Office, Travel*.
- Rules penalize incompatible or obsolete configurations (e.g., integrated graphics for heavy 3D rendering).

### 3. Interactive Comparison Matrix
- Side-by-side comparison of up to 3 selected laptops.
- Highlights best-in-class components (Best CPU, Highest RAM, Dedicated GPU, Best Price/Performance ratio).
- Toggleable difference-only filter for fast decision-making.

### 4. Technical Details & Academic Archival View
- Every laptop card provides a **Details Modal** showcasing hardware breakdowns, detected algorithm match reasons, and technical tradeoffs.
- Direct, clean, **unmonetized Amazon links** (`https://www.amazon.com/dp/{Product_code}`) without affiliate tracking or referral redirects.

---

## 💻 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Radix UI primitives |
| **Backend** | Python 3.10+, Flask 3.1, Gunicorn, Flasgger (OpenAPI/Swagger) |
| **Machine Learning** | PyTorch, SentenceTransformers (`paraphrase-multilingual-MiniLM-L12-v2`), NumPy, Scikit-learn |
| **Data Processing** | Pandas, PyArrow (Parquet), SQLite 3 |
| **Testing & Quality** | Vitest, React Testing Library, ESLint 10, Python Unittest |
| **Deployment** | Docker, Hugging Face Spaces (Backend), Render / Vercel (Frontend) |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ and **npm**
- **Python** 3.10+ (or Conda / uv)
- **Git**

### 1. Clone the Repository
```bash
git clone https://github.com/Antonino545/FindYourLaptop.git
cd FindYourLaptop
```

### 2. Start the Backend API (Flask)
```bash
cd Python

# Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the Flask API
python webapp/app.py
```
*The API starts at `http://127.0.0.1:5000` with Swagger docs available at `http://127.0.0.1:5000/apidocs`.*

### 3. Start the Frontend (React + Vite)
In a new terminal window:
```bash
cd React

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```
*Open `http://localhost:5173` in your browser.*

---

## 🧪 Testing & Quality Assurance

Both frontend and backend suites are automated and reproducible:

### Frontend Unit & Integration Tests (101 Tests)
```bash
cd React
npm test          # Runs 101 tests across 11 test suites
npm run lint      # Runs ESLint 10 with 0 errors
npm run build     # Verifies TypeScript compilation and production bundle
```

### Backend Automated Tests
```bash
cd Python
# Run feedback submission test
python test/test_feedback.py

# Run deep semantic search validation across all multilingual categories
python test/test_semantic_search.py
```

---

## 📦 Data Pipeline (Optional Execution)

The repository already includes the pre-processed Parquet dataset (`data/LaptopDataCleanedCategory.parquet`) and vector embeddings (`data/laptop_embeddings.npy`).

To re-run the entire data ingestion, standardization, and TCL consistency pipeline from scratch:
```bash
cd Python
python pipeline/run_pipeline.py
```

---

## 🚀 Deployment on Render (render.com)

FindYourLaptop is pre-configured for deployment on **Render's Free Tier** (512 MB RAM, zero recurring hosting costs).

### Option 1: 1-Click Blueprint (Recommended)

1. Fork or push this repository to GitHub.
2. Sign in to your [Render Dashboard](https://dashboard.render.com).
3. Click **New +** and select **Blueprint**.
4. Connect this repository. Render will automatically detect the [`render.yaml`](render.yaml) specification.
5. Click **Apply**.
6. Render builds the multi-stage Docker container (compiling the React frontend, packaging the Flask backend, and mounting the pre-computed 2023 catalog and vector embeddings) and launches the service.
7. Your application will be live at `https://<service-name>.onrender.com`.

### Option 2: Manual Web Service (Docker)

If creating a service manually:
- **Environment**: `Docker`
- **Instance Type**: `Free` (512 MB RAM)
- **Health Check Path**: `/health`
- **Environment Variables**:
  - `FLASK_DEBUG=0`
  - `ENABLE_HF_UPLOAD=0`

> **Note on Free Tier RAM Optimization**:  
> The backend runs Gunicorn with 1 worker and 4 worker threads (`--workers 1 --threads 4`). This ensures that only a single instance of PyTorch and the SentenceTransformer model (`paraphrase-multilingual-MiniLM-L12-v2`) is loaded into memory, keeping memory consumption strictly under Render's 512 MB limit (~448 MB RSS) with 0 OOM errors.

---

## 📜 Git Branch Structure

- **`main`** *(Active)*: The clean academic portfolio prototype. Uses exclusively the historical 2023 Amazon dataset, free of commercial integrations, affiliate links, and retailer scrapers.
- **`old`** *(Archived)*: Preserved snapshot of previous commercial and multi-store experiments for historical and developmental reference.

---

## 👨‍💻 Author

**Antonino Incorvaia**  
*Computer Science Graduate (2025)*  
Email: [ciao@antoninoincorvaia.com](mailto:ciao@antoninoincorvaia.com)  
Project Repository: [github.com/Antonino545/FindYourLaptop](https://github.com/Antonino545/FindYourLaptop)

---

## 📄 License

This project is licensed under the [MIT License](LICENSE) - feel free to inspect, evaluate, and learn from the codebase.
