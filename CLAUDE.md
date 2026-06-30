# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

FindYourLaptop is an intelligent laptop recommendation system that processes laptop data, builds a semantic search engine, and provides a React web interface. The project consists of:
- A Python data pipeline for extracting, cleaning, and classifying laptop data
- A Flask backend API serving semantic search via sentence transformers
- A React frontend with dynamic translations and premium UI components

## Common Commands

### Data Pipeline (Python)
```bash
# Install Python dependencies
cd Python
pip install -r requirements.txt

# Run the full data pipeline (downloads, cleans, classifies, generates embeddings)
python pipeline/run_pipeline.py
```

### Backend API (Flask)
```bash
# After pipeline completes, start the Flask server
cd Python/webapp
python app.py
# Server runs on http://127.0.0.1:5000
```

### Frontend (React)
```bash
# Install Node.js dependencies
cd React
npm install

# Start development server
npm run dev
# Frontend runs on http://localhost:5173

# Build for production
npm run build

# Preview production build
npm run preview
```

### Testing
```bash
# Python semantic search test suite (requires pipeline output)
cd Python/test
python test_semantic_search.py

# React unit tests
cd React
npm test              # Runs vitest once
npm run test:watch    # Watch mode
npm run test:ui       # UI mode
npm run test:coverage # With coverage
```

### Linting
```bash
# React linting with ESLint
cd React
npm run lint
```

### Docker Deployment
```bash
# Build and run the Docker container (see Dockerfile for details)
docker build -t find-your-laptop .
docker run -p 7860:7860 find-your-laptop
```

### Environment Variables
- `.env` files exist in Python/ and React/ directories for configuration
- Do not commit sensitive values; these are already in `.gitignore`

## Code Architecture and Structure

### Python Backend
- `pipeline/`: End-to-end data processing
  - `run_pipeline.py`: Main entry point orchestrating the pipeline
  - `standardize.py`: Normalizes specs (CPU, GPU, OS, RAM)
  - `categorize.py`: TCL rule engine for laptop classification
  - `parsers/`: Individual normalizers for each spec type
- `src/`: Core TCL logic and ontology
  - `classifier/`: Reasoner scoring logic
  - `cocos/`: COCOS (Conceptual Components) generator
  - `prototype/`: Prototype definitions generator
  - `onto/`: Ontology rules and consistency checking
- `webapp/`: Flask API server
  - `app.py`: Main Flask application
  - `SemanticSearch.py`: Semantic search functionality using sentence transformers
- `test/`: Test suites
  - `test_semantic_search.py`: Deep correctness & multilingual test suite

### React Frontend
- `src/`: Application source
  - `components/`: Reusable UI components (Catppuccin-styled)
  - `context/`: React context for state and language management
  - `translations/`: Dynamic dictionaries for IT, EN, ES, FR, DE
  - `utils/`: API clients and spec formatters
- `public/`: Static assets
- Configuration: `vite.config.ts`, `eslint.config.js`, `vitest.config.ts`, `tsconfig*.json`

### Data Directory
- `raw/`: Downloaded source CSV files
- `intermediate/`: SQLite database (`laptops.db`) during processing
- `prototypes/`: Generated TCL prototype JSON files
- `cocos/`: Generated COCOS component JSON files
- `LaptopDataCleanedCategory.parquet`: Final cleaned dataset
- `laptop_embeddings.npy`: Precomputed sentence transformer embeddings

## Development Workflow
1. Update laptop data: Run the Python pipeline to regenerate Parquet and embeddings
2. Modify backend: Update Flask API in `Python/webapp/` and restart server
3. Modify frontend: Update React components in `React/src/` and use `npm run dev` for hot reload
4. Test changes: Run Python test suite and React vitest tests
5. Lint frontend: Run `npm run lint` in React directory