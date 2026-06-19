import os
import sys
import logging
from pathlib import Path

# ---------------------------------------------------------------------------
# Logging configuration
# ---------------------------------------------------------------------------
_PROJECT_DIR = Path(__file__).resolve().parents[2]  # Go up two levels: webapp -> Python -> FindYourLaptop
_LOG_DIR = _PROJECT_DIR / "logs"
_LOG_DIR.mkdir(parents=True, exist_ok=True)
_LOG_FILE = _LOG_DIR / "flask.log"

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
from flask import Flask, render_template, redirect, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
import numpy as np
import pandas as pd

from src.classifier.ClassifiedThresholdBased import LaptopClassifier
from src.classifier.ScoreClassifier import ScoreClassifier
from webapp.semantic_search import perform_semantic_search


app = Flask(__name__)
ALLOWED_ORIGINS = [
    "https://findyourlaptop.onrender.com",
    "https://findyourlaptop-test.onrender.com"
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
CORS(app, resources={r"/*": {"origins": ALLOWED_ORIGINS}})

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

# Route for main page
@app.route('/')
def index():
    if os.getenv("DEBUG") == "1":
        logger.debug("DEBUG from env: %s", os.getenv("DEBUG"))
        logger.debug("Debug mode is on")
        base_dir = os.path.dirname(os.path.abspath(__file__))
        templates_path = os.path.join(base_dir, 'templates')
        return render_template('index.html', templates_path=templates_path)
    else:
        return jsonify({
            "status": "online",
            "message": "FindYourLaptop Flask API is running successfully!",
            "endpoints": {
                "/ClassifiedLaptop/<name>": "POST",
                "/SemanticSearch": "POST"
            }
        })


@app.route('/ClassifiedLaptop/<name>', methods=['POST','OPTIONS'])
def ClassifiedLaptop(name):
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
        # Exclude Amazon results (no affiliate links & old dataset)
        if 'Store' in df.columns:
            df = df[df['Store'].astype(str).str.lower() != 'amazon']
        if df.empty:
            return 'Nodata'
        df.drop(columns=['CPU_raw', 'GPU_raw'], inplace=True, errors='ignore')
        return df.to_json(orient='records')
    except Exception as e:
        logger.error(f"Error classifying laptop: {e}")
        return jsonify({"error": "An internal error occurred during classification."}), 500


@app.route('/SemanticSearch', methods=['POST', 'OPTIONS'])
def SemanticSearch():
    if request.method == 'OPTIONS':
        return '', 200

    # Check if embeddings are available
    if embedding_model is None or laptop_embeddings is None or laptop_df is None:
        logger.warning("Semantic search engine unavailable: missing model/embeddings/df")
        return jsonify({"error": "Semantic search engine is currently unavailable or indexing embeddings."}), 503

    try:
        # Get request params
        req_data = request.get_json() or {}

        # Input validation for query
        query_raw = req_data.get('query', '')
        if not isinstance(query_raw, str):
            return jsonify({"error": "Invalid query format."}), 400

        query = query_raw.strip()
        if len(query) > 500: # Limit query length to prevent DoS
            return jsonify({"error": "Query too long. Max 500 characters."}), 400

        if not query:
            return jsonify([])

        # Input validation for filters
        client_filters = req_data.get('filters', {})
        if not isinstance(client_filters, dict):
            client_filters = {}
        tags = req_data.get('tags', [])
        if not isinstance(tags, list):
            tags = []
        lang = req_data.get('lang', 'en')
        if not isinstance(lang, str) or lang not in ['en', 'it', 'es', 'fr', 'de']:
            lang = 'en'

        # Perform semantic search with custom hybrid scorer
        top_df = perform_semantic_search(
            query, client_filters, tags, laptop_df, embedding_model, laptop_embeddings, lang=lang
        )

        if top_df.empty:
            logger.debug("Semantic search returned empty results for query: %s", query)
            return jsonify([])

        return top_df.to_json(orient='records')

    except Exception as e:
        logger.error(f"Error in SemanticSearch: {e}")
        return jsonify({"error": "An internal error occurred during semantic search."}), 500


@app.route('/SubmitFeedback', methods=['POST', 'OPTIONS'])
def SubmitFeedback():
    if request.method == 'OPTIONS':
        return '', 200

    try:
        req_data = request.get_json() or {}
        query = req_data.get('query', '')
        feedback = req_data.get('feedback', '')
        feedback_reason = req_data.get('feedbackReason', '')
        search_mode = req_data.get('searchMode', '')
        client_filters = req_data.get('filters', {})
        results = req_data.get('results', [])

        # Limit to top 10 results
        results_subset = results[:10] if isinstance(results, list) else []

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

        # Write to logs/feedback.jsonl
        feedback_file = _LOG_DIR / "feedback.jsonl"
        import json
        with open(feedback_file, "a", encoding="utf-8") as f:
            f.write(json.dumps(feedback_entry, ensure_ascii=False) + "\n")

        logger.info("Feedback submitted successfully for query: %s", query)
        return jsonify({"status": "success", "message": "Feedback submitted successfully."})

    except Exception as e:
        logger.error(f"Error in SubmitFeedback: {e}")
        return jsonify({"error": "An internal error occurred during feedback submission."}), 500



if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5001))
    is_debug = os.environ.get("FLASK_ENV") == "development" or os.environ.get("DEBUG") == "1"
    logger.info("Starting Flask server on port %d (debug=%s)", port, is_debug)
    app.run(debug=is_debug, port=port)