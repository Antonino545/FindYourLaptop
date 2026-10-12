import os
import sys
import json
import unittest
from pathlib import Path

# Add Python directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Import app but avoid loading full transformer model if not needed
# (or let it load; since it's a test runner, let's keep it simple)
from webapp.app import app, _LOG_DIR

class FeedbackEndpointTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
        
        # Backup existing feedback file if it exists
        self.feedback_file = _LOG_DIR / "feedback.jsonl"
        self.backup_file = _LOG_DIR / "feedback.jsonl.bak"
        self.backup_exists = False
        if self.feedback_file.exists():
            self.feedback_file.rename(self.backup_file)
            self.backup_exists = True

    def tearDown(self):
        # Clean up test feedback file
        if self.feedback_file.exists():
            self.feedback_file.unlink()
        
        # Restore backup
        if self.backup_exists and self.backup_file.exists():
            self.backup_file.rename(self.feedback_file)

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
        
        # Verify the file was created and contents match
        self.assertTrue(self.feedback_file.exists())
        
        with open(self.feedback_file, 'r', encoding='utf-8') as f:
            lines = f.readlines()
            self.assertEqual(len(lines), 1)
            
            entry = json.loads(lines[0])
            self.assertEqual(entry["query"], "gaming laptop 16GB RAM")
            self.assertEqual(entry["feedback"], "I expected a laptop with RTX 4070 but got RTX 4050")
            self.assertEqual(entry["search_mode"], "semantic")
            self.assertEqual(entry["feedback_reason"], "Results are not relevant")
            self.assertEqual(entry["filters"]["os"], "windows")
            self.assertEqual(entry["results_count"], 12)
            
            # Check results list has exactly 10 items (truncated)
            self.assertEqual(len(entry["results"]), 10)
            self.assertEqual(entry["results"][0]["Product_code"], "LP01")
            self.assertEqual(entry["results"][0]["Title"], "Laptop Alpha")
            self.assertEqual(entry["results"][9]["Product_code"], "LP10")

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
