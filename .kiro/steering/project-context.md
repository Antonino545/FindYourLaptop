# FindYourLaptop — Project Context

## What It Is

Intelligent laptop recommendation system (Bachelor's Thesis). Users describe their needs and get ranked laptop recommendations from an Amazon dataset. Deployed on **Hugging Face Spaces** (backend, Docker, port 7860) and **Render** (frontend).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, Radix UI, React Router v7, Axios |
| Backend | Python 3.11, Flask, Flask-CORS, SentenceTransformers |
| Data | SQLite (intermediate), Apache Parquet (final dataset), NumPy `.npy` (embeddings) |
| ML Model | `paraphrase-multilingual-MiniLM-L12-v2` (SentenceTransformers) |
| Styling | Catppuccin dark theme — base `#1e1e2e`, accent purple `#cba6f7`, blue `#89b4fa`, surface `#313244` |
| Icons | Lucide React |
| i18n | 5 languages: IT (default), EN, ES, FR, DE — `React/src/translations/translations.json` |

---

## Project Structure

```
FindYourLaptop/
├── Python/
│   ├── pipeline/              # Offline data pipeline
│   │   ├── run_pipeline.py    # CLI entrypoint: ingest → standardize → embeddings
│   │   ├── standardize.py     # Parses + cleans laptop specs, writes Parquet
│   │   ├── categorize.py      # TCL rule engine scoring
│   │   ├── parsers/           # cpu.py, gpu.py, ram.py, storage.py, os_parser.py
│   │   └── stores/            # amazon.py, without_store.py (ingestors)
│   ├── src/
│   │   ├── classifier/
│   │   │   ├── ClassifiedThresholdBased.py  # LaptopClassifier — main scoring class
│   │   │   ├── ScoreClassifier.py           # Weight constants dataclass
│   │   │   └── generate_embeddings.py       # Generates laptop_embeddings.npy
│   │   ├── cocos/
│   │   │   ├── CocosGenerator.py            # Builds category pair JSON files
│   │   │   ├── CocosReader.py               # Reads cocos JSON into dicts
│   │   │   └── LaptopCheckConsistency.py
│   │   ├── prototype/
│   │   │   └── LaptopGenerateCategoryPrototype.py  # Generates prototype JSON per category
│   │   └── onto/
│   │       └── ManageOntology.py            # OWL ontology management
│   └── webapp/
│       ├── app.py             # Flask app — two endpoints
│       ├── SemanticSearch.py  # Full NLP search engine
│       └── reference/         # JSON config files (no code change needed)
│           ├── brands.json, brand_misspellings.json
│           ├── negations.json, conjunctions.json, preferences.json
│           ├── os_patterns.json, spec_patterns.json, cpu_family_patterns.json
│           ├── form_factors.json, gpu_negations.json
│           ├── budget_patterns.json, scoring_heuristics.json
│           ├── multilingual_keywords.json
│           └── keywords/      # Per-intent keyword lists (gaming.json, study.json, etc.)
├── React/
│   └── src/
│       ├── App.tsx            # Root — holds ALL state, passes down as props
│       ├── types/Laptop.ts    # Laptop interface (single source of truth)
│       ├── context/
│       │   ├── AppStateContext.tsx    # Global: laptops[], loading, alert, filters
│       │   └── LanguageContext.tsx    # Global: language, t() translation function
│       ├── lib/
│       │   ├── CategoryData.ts        # 8 categories with ids, icons, colors
│       │   ├── displayMaps.ts         # Spec display formatters
│       │   ├── InspiringPrompts.ts    # Random search prompt suggestions
│       │   └── utils.ts               # cn() and other utilities
│       ├── hooks/
│       │   └── useLaptopComparison.ts
│       ├── utils/
│       │   └── laptopApi.ts   # fetchLaptops(), fetchLaptopsSemantic(), filterLaptopsByAdvanced()
│       ├── translations/
│       │   ├── translations.json  # All UI strings for all 5 languages
│       │   └── index.ts
│       └── components/
│           ├── GuidedFinderWizard.tsx           # Main wizard container (entry point for users)
│           ├── GuidedFinderWizard/              # Wizard sub-components
│           │   ├── AdvancedFiltersPanel.tsx     # Filter dropdowns panel
│           │   ├── SearchModeSection.tsx        # Toggle classic/semantic + search input
│           │   ├── SearchCta.tsx                # "Find my laptop" button area
│           │   ├── IntentSummary.tsx            # Selected intent summary display
│           │   ├── semanticQuery.ts             # Query helpers
│           │   ├── constants.ts                 # Wizard step constants
│           │   └── types.ts                     # Wizard prop types
│           ├── SearchButton.tsx                 # Hidden button, programmatically clicked
│           ├── LaptopResults.tsx                # Renders list of LaptopCard
│           ├── LaptopCard.tsx                   # Individual laptop card with specs + compare
│           ├── CategorySelector.tsx             # Category pill selector
│           ├── BudgetSelector.tsx               # Budget range slider
│           ├── SelectedFiltersSummary.tsx        # Active filters chips
│           ├── FloatingComparisonBar.tsx         # Sticky bottom bar for selected laptops
│           ├── ComparisonModal.tsx              # Side-by-side spec matrix (max 3, max 2 mobile)
│           ├── AlertContainer.tsx               # Toast-style alert messages
│           ├── Navbar.tsx                        # Top nav with language switcher
│           ├── Footer.tsx                        # Links to Terms/Privacy modal
│           ├── TermsAndCopyright.tsx             # Multi-tab modal (terms, privacy, cookies, affiliate, contact)
│           ├── CookieConsent.tsx                # Cookie banner (persisted in localStorage)
│           └── LoadingSpinner.tsx
└── data/                        # Pre-computed artifacts (do NOT commit large files)
    ├── raw/                     # Source CSVs (AmazonLaptopData.csv, etc.)
    ├── intermediate/laptops.db  # SQLite
    ├── prototypes/              # Per-category prototype JSON (Gaming.json, Travel.json, etc.)
    ├── cocos/                   # Pairwise category COCOS JSON (Gaming_Travel.json, etc.) — 56 files
    ├── LaptopDataCleanedCategory.parquet  # Final dataset loaded in memory at Flask startup
    └── laptop_embeddings.npy    # Pre-computed sentence embeddings for all laptops
```

---

## Flask API Endpoints

### `POST /ClassifiedLaptop/<name>`
- `name` = category ID or `Category1_Category2` (e.g. `Gaming`, `Gaming_Travel`)
- Looks for `data/cocos/<name>.json` first, then falls back to `data/prototypes/<name>.json`
- Runs `LaptopClassifier.classify_single()` → returns JSON array sorted by Score desc, Price asc, Year desc
- Drops `CPU_raw` and `GPU_raw` columns before returning

### `POST /SemanticSearch`
```json
{ "query": "string (max 500 chars)", "filters": {}, "tags": [] }
```
- Encodes query via SentenceTransformer, computes cosine similarity vs `laptop_embeddings.npy`
- Runs `detect_search_intents()` + `apply_ui_tag_intents()` → `apply_hybrid_scoring_heuristics()`
- Runs `apply_data_quality_penalties()` → `build_match_explanations()` (MatchReasons + Tradeoffs)
- Returns top-N results as JSON

---

## Classification System (TCL / COCOS)

### 8 Categories
`Gaming`, `Workstation`, `Creative`, `Travel`, `Education`, `Everyday`, `Professional`, `Office`

### Scoring Constants (`ScoreClassifier`)
```python
HEAD_TYPICAL_WEIGHT     = 0.1   # Typical property match in primary concept
HEAD_RIGID_WEIGHT       = 0.1   # Rigid (must-match) in primary concept
MODIFIER_TYPICAL_WEIGHT = 0.1   # Typical in secondary concept
MODIFIER_RIGID_WEIGHT   = 0.1   # Rigid in secondary concept
CLASSIFICATION_THRESHOLD = 1.4  # Min total_score to classify (halved if no modifier)
MAX_SCORE_FOR_COLUMN    = 0.2   # Cap per column to avoid over-contribution
```

### 14 Scored Columns
`DiskCapacity`, `CPU`, `GPU`, `OS`, `ItemWeight`, `Resolution`, `RAM`, `Length`*, `Width`*, `Height`*, `DedicatedGPU`, `ScreenSize`, `Touchscreen`, `Convertible`
(*marked unreliable in ScoreClassifier comments)

### Final Score Formula
`Score = (logical_match_score × 0.85) + (hardware_capability_index × 100 × 0.15)`
Clamped to `[0, 100]`.

---

## Laptop Data Shape (`Laptop` interface)

```typescript
interface Laptop {
  Title, Images, Score, CPU, RAM, Storage, GPU,
  DedicatedGPU: boolean, ScreenSize, Resolution, OS, Brand, Year,
  ItemWeight, ItemWeightKg, LaptopMeasurements,
  Touchscreen: boolean, Category, Price, Store,
  Product_code, Affiliate_link,
  Convertible: boolean,
  MatchReasons?: string[],   // from SemanticSearch
  Tradeoffs?: string[]       // from SemanticSearch
}
```

---

## Frontend State Management

### `AppStateContext` (global)
```typescript
{ laptops: Laptop[], setLaptops, loading: boolean, setLoading, alert: string, setAlert, filters: Filters, setFilters }
```

### `App.tsx` (local state — passed as props to wizard)
```typescript
selectedCategories: { primary: string|null, secondary: string|null }
filters: { os, ram, storage, processor, graphics, brand, gpuType, screenSize, feature, store, budget: {min,max} }
semanticQuery: string
searchMode: 'classic' | 'semantic'   // default: 'semantic'
comparisonList: Laptop[]             // max 3 (desktop), max 2 (mobile)
```

---

## Key Patterns & Conventions

- **Search trigger**: `SearchButton` is hidden in DOM (`<div className="hidden">`), triggered by `document.getElementById('find-laptop-button').click()`. Wizard calls `triggerSearch()` which clicks this button.
- **Debounced auto-search**: after first search, filter changes auto-trigger re-search with 500ms debounce.
- **Client-side post-filter**: server returns broad results; `filterLaptopsByAdvanced()` in `laptopApi.ts` handles OS/RAM/storage/brand/GPU/screenSize/feature/graphics locally.
- **Translation**: all user-facing strings use `t('key')`. Missing keys fall back to the key string itself. Add new keys to `translations.json` for all 5 languages.
- **Catppuccin colors**: use the existing CSS variables / hardcoded HEX values — do not introduce new color systems.
- **CORS**: Flask whitelists `localhost:5173`, `localhost:4173`, `findyourlaptop.onrender.com`. Add new origins to `ALLOWED_ORIGINS` in `app.py`.
- **Auth**: optional `VITE_TOKEN_KEY_SERVER` env var for HF Spaces Bearer token; `VITE_API_URL` for production API base URL.
- **Comparison identity**: two laptops are "same" if `Product_code + Title + RAM + Storage + CPU + GPU + Price` all match.

---

## Known Issues / TODOs
- **No frontend tests**: only `Python/test/test_semantic_search.py` exists on the backend side.

---

## Running Locally

```bash
# Backend
cd Python
pip install -r requirements.txt
python pipeline/run_pipeline.py          # one-time: builds Parquet + embeddings
cd webapp && python app.py               # starts Flask on http://127.0.0.1:5001

# Frontend
cd React
npm install
npm run dev                              # http://localhost:5173
```

Dev proxy: Vite proxies `/ClassifiedLaptop/` and `/SemanticSearch` to Flask in dev mode (configured in `vite.config.ts`).
