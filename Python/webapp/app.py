import json
import os
import sqlite3
import sys
import logging
from contextlib import closing
from pathlib import Path

# ---------------------------------------------------------------------------
# Logging configuration
# ---------------------------------------------------------------------------
# Use the persistent volume when one is mounted at /data (see docker-compose.yml)
if os.path.exists("/data"):
    _LOG_DIR = Path("/data/logs")
else:
    _PROJECT_DIR = Path(__file__).resolve().parents[2]  # Go up two levels: webapp -> Python -> FindYourLaptop
    _LOG_DIR = _PROJECT_DIR / "logs"

_LOG_DIR.mkdir(parents=True, exist_ok=True)
_LOG_FILE = _LOG_DIR / "flask.log"
_FEEDBACK_DB = _LOG_DIR / "feedback.db"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.FileHandler(_LOG_FILE, encoding="utf-8"),
        logging.StreamHandler(sys.stdout),
    ],
)
logger = logging.getLogger(__name__)

base_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.append(os.path.join(base_dir, '..'))
print("DEBUG sys.path:", sys.path)
print("DEBUG cwd:", os.getcwd())
try:
    src_dir = os.path.join(base_dir, '../src')
    print("DEBUG contents of Python/src:", os.listdir(src_dir))
    cocos_dir = os.path.join(src_dir, 'cocos')
    print("DEBUG contents of Python/src/cocos:", os.listdir(cocos_dir))
except Exception as e:
    print("DEBUG error listing directories:", e)

from dotenv import load_dotenv
from flask import Flask, render_template, redirect, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from werkzeug.exceptions import HTTPException
import numpy as np
import pandas as pd

from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_limiter.errors import RateLimitExceeded
from flasgger import Swagger
from pydantic import BaseModel, Field, ValidationError, model_validator
from typing import Optional, List, Dict, Any

from src.classifier.ClassifiedThresholdBased import LaptopClassifier
from src.classifier.ScoreClassifier import ScoreClassifier
from webapp.semantic_search import perform_semantic_search

# Check if pre-built React frontend exists for unified full-stack serving
_REACT_DIST = (Path(__file__).resolve().parents[2] / "React" / "dist")
if _REACT_DIST.exists():
    app = Flask(__name__, static_folder=str(_REACT_DIST), static_url_path="")
else:
    app = Flask(__name__)

app.config['MAX_CONTENT_LENGTH'] = 1 * 1024 * 1024  # Limit request payload size to 1MB

ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
]
cors_env = os.environ.get("CORS_ORIGIN", "")
if cors_env:
    for origin in cors_env.split(","):
        origin_clean = origin.strip()
        if origin_clean and origin_clean not in ALLOWED_ORIGINS:
            ALLOWED_ORIGINS.append(origin_clean)

CORS(app, resources={r"/*": {"origins": ALLOWED_ORIGINS}})

# Inject security headers on every response
@app.after_request
def add_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['X-XSS-Protection'] = '1; mode=block'
    response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    
    # Relax CSP only for Swagger documentation UI and assets to allow inline styles/scripts and Google Fonts
    if request.path.startswith('/docs') or request.path.startswith('/flasgger_static') or request.path == '/apispec_1.json':
        response.headers['Content-Security-Policy'] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' data: https://fonts.gstatic.com; "
            "img-src 'self' data:; "
            "frame-ancestors 'none'; "
            "object-src 'none';"
        )
    else:
        response.headers['Content-Security-Policy'] = "default-src 'self'; frame-ancestors 'none'; object-src 'none';"
    return response


# Initialize rate limiter (default limits: 100 per hour, 20 per minute globally)
limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    default_limits=["100 per hour", "20 per minute"],
    storage_uri="memory://"
)

# Customize rate limit error handler
@app.errorhandler(RateLimitExceeded)
def handle_rate_limit_exceeded(e):
    return jsonify({
        "error": "Rate limit exceeded. Please try again later.",
        "description": str(e.description)
    }), 429

# Configure Flasgger custom options and metadata
swagger_config = {
    "headers": [],
    "specs": [
        {
            "endpoint": "apispec_1",
            "route": "/apispec_1.json",
            "rule_filter": lambda rule: True,
            "model_filter": lambda tag: True,
        }
    ],
    "static_url_path": "/flasgger_static",
    "specs_route": "/docs/",
}

swagger_template = {
    "swagger": "2.0",
    "info": {
        "title": "FindYourLaptop API",
        "description": "API for FindYourLaptop, an intelligent laptop recommendation system. Includes endpoints for classified laptop categories, semantic search powered by sentence transformers, and feedback recording.",
        "contact": {
            "responsibleOrganization": "FindYourLaptop Team",
            "responsibleDeveloper": "Developer",
            "email": "developer@example.com",
            "url": "https://github.com/Antonino54/FindYourLaptop"
        },
        "version": "1.0.0"
    },
    "schemes": [
        "http",
        "https"
    ]
}

# Initialize Swagger documentation UI
swagger = Swagger(app, config=swagger_config, template=swagger_template)


# Define Pydantic request models
class SemanticSearchRequestModel(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    filters: Optional[Dict[str, Any]] = Field(default_factory=dict)
    tags: Optional[List[str]] = Field(default_factory=list)
    lang: Optional[str] = Field(default="en")

class FeedbackRequestModel(BaseModel):
    query: Optional[str] = Field(default="", max_length=1000)
    feedback: str = Field(default="", max_length=1000)
    feedbackReason: Optional[str] = Field(default="None", max_length=1000)
    searchMode: Optional[str] = Field(default="", max_length=50)
    filters: Optional[Dict[str, Any]] = Field(default_factory=dict)
    results: Optional[List[Dict[str, Any]]] = Field(default_factory=list)

    @model_validator(mode="after")
    def require_text_or_reason(self):
        # The form sends the string "None" when no reason is selected
        reason = (self.feedbackReason or "").strip()
        if not self.feedback.strip() and reason in ("", "None"):
            raise ValueError("Provide a feedback text or a reason.")
        return self

conf = ScoreClassifier()
classifier = LaptopClassifier(conf)

load_dotenv()

base_dir = os.path.dirname(os.path.abspath(__file__))
laptop_path = os.path.join(base_dir, '../../data/LaptopDataCleanedCategory.parquet')
laptop_df = None

try:
    if os.path.exists(laptop_path):
        logger.info(f"Pre-loading laptop dataset from {laptop_path}...")
        laptop_df = pd.read_parquet(laptop_path)
    else:
        logger.warning(f"Laptop dataset not found at {laptop_path}")
except Exception as e:
    logger.error(f"Error loading laptop dataset: {e}")

# Initialize SentenceTransformer model and load vector embeddings
embedding_model = None
laptop_embeddings = None

try:
    from sentence_transformers import SentenceTransformer
    embeddings_path = os.path.join(base_dir, '../../data/laptop_embeddings.npy')

    logger.info("Loading SentenceTransformer model ('paraphrase-multilingual-MiniLM-L12-v2')...")
    embedding_model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')

    if os.path.exists(embeddings_path):
        logger.info(f"Loading pre-computed laptop embeddings from {embeddings_path}...")
        laptop_embeddings = np.load(embeddings_path)
        logger.info("--> Pre-computed laptop embeddings loaded successfully!")
    else:
        logger.warning(f"Pre-computed embeddings not found at {embeddings_path}. Run generate_embeddings.py first.")
    logger.info("--> Flask API initialization completed. Ready to receive requests!")
except Exception as e:
    logger.error(f"Error initializing SentenceTransformer or loading embeddings: {e}")

@app.route('/health', methods=['GET'])
@limiter.exempt
def health():
    """
    Health check endpoint for Render, container orchestrators, and monitoring.
    ---
    responses:
      200:
        description: Service status, dataset metrics, and model loading state.
    """
    return jsonify({
        "status": "healthy",
        "academic_catalog": "Amazon Laptop Product Catalog (2023)",
        "catalog_records": len(laptop_df) if laptop_df is not None else 0,
        "embeddings_loaded": laptop_embeddings is not None,
        "model_loaded": embedding_model is not None
    }), 200



@app.route('/ClassifiedLaptop/<name>', methods=['POST','OPTIONS'])
@limiter.limit("60 per minute")
def ClassifiedLaptop(name):
    """
    Get classified laptops by category name.
    ---
    parameters:
      - name: name
        in: path
        type: string
        required: true
        description: The name of the laptop category (e.g. gaming, office, creative).
    responses:
      200:
        description: JSON array of classified laptops.
      400:
        description: Invalid category name.
      503:
        description: Dataset not loaded.
    """
    if request.method == 'OPTIONS':
        return '', 200

    if laptop_df is None:
        logger.error("Laptop dataframe is None")
        return 'Nodata', 503

    safe_name = secure_filename(name)
    if not safe_name:
        return jsonify({"error": "Invalid category name"}), 400

    base_dir = os.path.dirname(os.path.abspath(__file__))
    # Try combined category first (in data/cocos)
    CocosPath = os.path.join(base_dir, f'../../data/cocos/{safe_name}.json')
    # Fallback to single category (in data/prototypes) if combined not found
    if not os.path.exists(CocosPath):
        CocosPath = os.path.join(base_dir, f'../../data/prototypes/{safe_name}.json')

    if not os.path.exists(CocosPath):
        logger.debug("CocosPath not found: %s", CocosPath)
        return 'Nodata'

    try:
        result = classifier.classify_single(CocosPath, safe_name, laptop_df)
        df = result.df
        if df is None or df.empty:
            logger.debug("Classification result empty for %s", safe_name)
            return 'Nodata'
        df = df.copy()
        df.drop(columns=['CPU_raw', 'GPU_raw'], inplace=True, errors='ignore')
        return df.to_json(orient='records')
    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Error classifying laptop: {e}")
        return jsonify({"error": "An internal error occurred during classification."}), 500


@app.route('/SemanticSearch', methods=['POST', 'OPTIONS'])
@limiter.limit("30 per minute")
def SemanticSearch():
    """
    Perform a semantic search for laptops using natural language.
    ---
    parameters:
      - name: body
        in: body
        required: true
        schema:
          id: SemanticSearchRequest
          required:
            - query
          properties:
            query:
              type: string
              maxLength: 500
              description: The natural language search query.
            filters:
              type: object
              description: Spec filters (budget, OS, RAM, etc.).
            tags:
              type: array
              items:
                type: string
              description: Feature tags.
            lang:
              type: string
              enum: [en, it, es, fr, de]
              default: en
              description: ISO language code for explanations.
    responses:
      200:
        description: ranked array of matching laptops.
      400:
        description: Validation or parameter error.
      503:
        description: Search engine unavailable.
    """
    if request.method == 'OPTIONS':
        return '', 200

    # Check if embeddings are available
    if embedding_model is None or laptop_embeddings is None or laptop_df is None:
        logger.warning("Semantic search engine unavailable: missing model/embeddings/df")
        return jsonify({"error": "Semantic search engine is currently unavailable or indexing embeddings."}), 503

    try:
        req_json = request.get_json() or {}
        validated_data = SemanticSearchRequestModel(**req_json)
    except ValidationError as err:
        errors = [{"field": " -> ".join(map(str, e["loc"])), "message": e["msg"]} for e in err.errors()]
        return jsonify({"error": "Validation Error", "details": errors}), 400

    try:
        query = validated_data.query.strip()
        if not query:
            return jsonify([])

        client_filters = validated_data.filters or {}
        tags = validated_data.tags or []
        lang = validated_data.lang or "en"
        if lang not in ['en', 'it', 'es', 'fr', 'de']:
            lang = 'en'

        # Perform semantic search with custom hybrid scorer
        top_df = perform_semantic_search(
            query, client_filters, tags, laptop_df, embedding_model, laptop_embeddings, lang=lang
        )

        if top_df.empty:
            logger.debug("Semantic search returned empty results for query: %s", query)
            return jsonify([])

        return top_df.to_json(orient='records')

    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Error in SemanticSearch: {e}")
        return jsonify({"error": "An internal error occurred during semantic search."}), 500


def save_feedback(entry: Dict[str, Any]) -> None:
    """Append one feedback entry to the SQLite database, creating it on first use."""
    row = {
        **entry,
        "filters": json.dumps(entry["filters"], ensure_ascii=False),
        "results": json.dumps(entry["results"], ensure_ascii=False),
    }
    # closing() releases the connection, "with conn" commits or rolls back
    with closing(sqlite3.connect(_FEEDBACK_DB, timeout=10)) as conn, conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                query TEXT NOT NULL,
                feedback TEXT NOT NULL,
                feedback_reason TEXT NOT NULL,
                search_mode TEXT NOT NULL,
                filters TEXT NOT NULL,
                results_count INTEGER NOT NULL,
                results TEXT NOT NULL
            )
        """)
        conn.execute("""
            INSERT INTO feedback (timestamp, query, feedback, feedback_reason,
                                  search_mode, filters, results_count, results)
            VALUES (:timestamp, :query, :feedback, :feedback_reason,
                    :search_mode, :filters, :results_count, :results)
        """, row)


@app.route('/SubmitFeedback', methods=['POST', 'OPTIONS'])
@limiter.limit("5 per minute")
def SubmitFeedback():
    """
    Submit user search feedback and save it persistently.
    ---
    parameters:
      - name: body
        in: body
        required: true
        schema:
          id: FeedbackRequest
          properties:
            query:
              type: string
              maxLength: 1000
              description: The user query string.
            feedback:
              type: string
              maxLength: 1000
              description: Feedback text detail. Required when no reason is given.
            feedbackReason:
              type: string
              maxLength: 1000
              description: Categorized reason. Required when the feedback text is empty.
            searchMode:
              type: string
              enum: [classic, semantic]
              description: Search mode.
            filters:
              type: object
              description: Active filters.
            results:
              type: array
              items:
                type: object
              description: Displayed results subset.
    responses:
      200:
        description: Feedback recorded successfully.
      400:
        description: Validation or parameter error.
    """
    if request.method == 'OPTIONS':
        return '', 200

    try:
        req_json = request.get_json() or {}
        validated_data = FeedbackRequestModel(**req_json)
    except ValidationError as err:
        errors = [{"field": " -> ".join(map(str, e["loc"])), "message": e["msg"]} for e in err.errors()]
        return jsonify({"error": "Validation Error", "details": errors}), 400

    try:
        query = validated_data.query or ""
        feedback = validated_data.feedback
        feedback_reason = validated_data.feedbackReason or "None"
        search_mode = validated_data.searchMode or ""
        client_filters = validated_data.filters or {}
        results = validated_data.results or []

        if search_mode and search_mode not in ['classic', 'semantic']:
            return jsonify({"error": "Invalid search mode value."}), 400

        # Limit to top 10 results
        results_subset = results[:10]

        # Use pandas Timestamp if loaded, else fallback to standard datetime
        try:
            timestamp = pd.Timestamp.now().isoformat()
        except Exception:
            import datetime
            timestamp = datetime.datetime.now().isoformat()

        feedback_entry = {
            "timestamp": timestamp,
            "query": query,
            "feedback": feedback,
            "feedback_reason": feedback_reason,
            "search_mode": search_mode,
            "filters": client_filters,
            "results_count": len(results),
            "results": [
                {
                    "Product_code": r.get("Product_code", "") if isinstance(r, dict) else "",
                    "Title": r.get("Title", "") if isinstance(r, dict) else "",
                    "Brand": r.get("Brand", "") if isinstance(r, dict) else "",
                    "Price": r.get("Price", 0) if isinstance(r, dict) else 0,
                    "CPU": r.get("CPU", "") if isinstance(r, dict) else "",
                    "GPU": r.get("GPU", "") if isinstance(r, dict) else "",
                    "RAM": r.get("RAM", "") if isinstance(r, dict) else "",
                    "Storage": r.get("Storage", "") if isinstance(r, dict) else "",
                    "Score": r.get("Score", 0) if isinstance(r, dict) else 0
                }
                for r in results_subset
            ]
        }

        save_feedback(feedback_entry)

        logger.info("Feedback submitted successfully for query: %s", query)
        return jsonify({"status": "success", "message": "Feedback submitted successfully."})

    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Error in SubmitFeedback: {e}")
        return jsonify({"error": "An internal error occurred during feedback submission."}), 500

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_spa(path):
    # If React build output exists, serve frontend assets with client-side SPA routing fallback
    if _REACT_DIST.exists():
        target_file = _REACT_DIST / path
        if path != "" and target_file.exists():
            return send_from_directory(str(_REACT_DIST), path)
        return send_from_directory(str(_REACT_DIST), "index.html")

    # API-only fallback when frontend is deployed separately or during backend-only development
    if path == "":
        return jsonify({
            "status": "online",
            "message": "FindYourLaptop Academic Prototype API is running successfully!",
            "academic_catalog": "Amazon Laptop Product Catalog (2023)",
            "endpoints": {
                "/health": "GET",
                "/ClassifiedLaptop/<name>": "POST",
                "/SemanticSearch": "POST",
                "/SubmitFeedback": "POST",
                "/docs": "GET"
            }
        })
    return jsonify({"error": "Resource not found"}), 404


if __name__ == '__main__':
    load_dotenv()
    port = int(os.environ.get("PORT", 5000))
    is_debug = os.environ.get("FLASK_DEBUG") == "1" or os.environ.get("DEBUG") == "1"
    logger.info("Starting Flask server on port %d (debug=%s)", port, is_debug)
    app.run(debug=is_debug, port=port)