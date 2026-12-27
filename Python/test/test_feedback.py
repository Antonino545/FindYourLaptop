import os
import sys
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

# Add Python directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Import app but avoid loading full transformer model if not needed
# (or let it load; since it's a test runner, let's keep it simple)
from webapp.app import app

class FeedbackEndpointTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

        # Write to a throwaway database, never to the real one
        tmp_dir = tempfile.TemporaryDirectory()
        self.addCleanup(tmp_dir.cleanup)
        self.feedback_db = Path(tmp_dir.name) / "feedback.db"
        db_patch = patch("webapp.app._FEEDBACK_DB", self.feedback_db)
        db_patch.start()
        self.addCleanup(db_patch.stop)

    def read_entries(self):
        with closing(sqlite3.connect(self.feedback_db)) as conn:
            conn.row_factory = sqlite3.Row
            return [dict(row) for row in conn.execute("SELECT * FROM feedback ORDER BY id")]

    def test_submit_feedback_success(self):
        payload = {
            "query": "gaming laptop 16GB RAM",
            "feedback": "I expected a laptop with RTX 4070 but got RTX 4050",
            "searchMode": "semantic",
            "feedbackReason": "Results are not relevant",
            "filters": {
                "os": "windows",
                "ram": "16"
            },
            "results": [
                {"Product_code": "LP01", "Title": "Laptop Alpha", "Brand": "BrandA", "Price": 1200, "CPU": "Intel i7", "GPU": "RTX 4050", "RAM": "16", "Storage": "512GB", "Score": 9.5},
                {"Product_code": "LP02", "Title": "Laptop Beta", "Brand": "BrandB", "Price": 1500, "CPU": "Intel i9", "GPU": "RTX 4050", "RAM": "16", "Storage": "1TB", "Score": 9.2},
                {"Product_code": "LP03", "Title": "Laptop Gamma", "Brand": "BrandC", "Price": 1800, "CPU": "Intel i9", "GPU": "RTX 4060", "RAM": "16", "Storage": "1TB", "Score": 9.0},
                {"Product_code": "LP04", "Title": "Laptop Delta", "Brand": "BrandD", "Price": 2200, "CPU": "Intel i9", "GPU": "RTX 4070", "RAM": "32", "Storage": "1TB", "Score": 8.8},
                # Add more to check list truncating to 10
                {"Product_code": "LP05", "Title": "Laptop 5", "Brand": "BrandA", "Price": 1000},
                {"Product_code": "LP06", "Title": "Laptop 6", "Brand": "BrandA", "Price": 1000},
                {"Product_code": "LP07", "Title": "Laptop 7", "Brand": "BrandA", "Price": 1000},
                {"Product_code": "LP08", "Title": "Laptop 8", "Brand": "BrandA", "Price": 1000},
                {"Product_code": "LP09", "Title": "Laptop 9", "Brand": "BrandA", "Price": 1000},
                {"Product_code": "LP10", "Title": "Laptop 10", "Brand": "BrandA", "Price": 1000},
                {"Product_code": "LP11", "Title": "Laptop 11", "Brand": "BrandA", "Price": 1000},
                {"Product_code": "LP12", "Title": "Laptop 12", "Brand": "BrandA", "Price": 1000}
            ]
        }
        
        response = self.app.post('/SubmitFeedback', 
                                 data=json.dumps(payload),
                                 content_type='application/json')
        
        self.assertEqual(response.status_code, 200)
        res_data = json.loads(response.data)
        self.assertEqual(res_data.get("status"), "success")
        
        entries = self.read_entries()
        self.assertEqual(len(entries), 1)

        entry = entries[0]
        self.assertEqual(entry["query"], "gaming laptop 16GB RAM")
        self.assertEqual(entry["feedback"], "I expected a laptop with RTX 4070 but got RTX 4050")
        self.assertEqual(entry["search_mode"], "semantic")
        self.assertEqual(entry["feedback_reason"], "Results are not relevant")
        self.assertEqual(json.loads(entry["filters"])["os"], "windows")
        self.assertEqual(entry["results_count"], 12)

        # Only the first 10 results are kept
        results = json.loads(entry["results"])
        self.assertEqual(len(results), 10)
        self.assertEqual(results[0]["Product_code"], "LP01")
        self.assertEqual(results[0]["Title"], "Laptop Alpha")
        self.assertEqual(results[9]["Product_code"], "LP10")

    def test_submit_feedback_with_reason_only(self):
        response = self.app.post('/SubmitFeedback', json={
            "query": "",
            "feedback": "",
            "feedbackReason": "Prices are incorrect",
            "searchMode": "semantic",
        })

        self.assertEqual(response.status_code, 200)
        entry = self.read_entries()[0]
        self.assertEqual(entry["feedback"], "")
        self.assertEqual(entry["feedback_reason"], "Prices are incorrect")
        self.assertEqual(entry["query"], "")

    def test_submit_feedback_without_text_or_reason_is_rejected(self):
        response = self.app.post('/SubmitFeedback', json={
            "feedback": "   ",
            "feedbackReason": "None",
            "searchMode": "semantic",
        })

        self.assertEqual(response.status_code, 400)
        self.assertFalse(self.feedback_db.exists())

    def test_health_endpoint(self):
        response = self.app.get('/health')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(data.get("status"), "healthy")
        self.assertIn("academic_catalog", data)
        self.assertGreater(data.get("catalog_records", 0), 0)

    def test_spa_serving_fallback(self):
        response = self.app.get('/')
        self.assertEqual(response.status_code, 200)
        # Since React/dist exists, it should serve the HTML app
        self.assertTrue(b"html" in response.data.lower() or b"status" in response.data.lower())

if __name__ == '__main__':
    unittest.main()
