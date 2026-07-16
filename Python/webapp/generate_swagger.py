import os
import sys
import json
import yaml

# Add the parent directory of webapp (which is Python) to the path if not already there
# so we can import src and webapp correctly.
base_dir = os.path.dirname(os.path.abspath(__file__))
project_dir = os.path.abspath(os.path.join(base_dir, ".."))
if project_dir not in sys.path:
    sys.path.insert(0, project_dir)

# Import the Flask application
from webapp.app import app

def generate_docs():
    print("Initializing Flask test client...")
    client = app.test_client()

    print("Fetching Swagger specification from /apispec_1.json...")
    response = client.get("/apispec_1.json")
    if response.status_code != 200:
        print(f"Error: Failed to fetch swagger specification. Status code: {response.status_code}")
        sys.exit(1)

    spec_dict = response.get_json()
    if not spec_dict:
        print("Error: Swagger spec is empty.")
        sys.exit(1)

    # Resolve target docs/ directory at root of project
    # project_dir is FindYourLaptop/Python, root is FindYourLaptop
    root_dir = os.path.abspath(os.path.join(project_dir, ".."))
    docs_dir = os.path.join(root_dir, "docs")
    os.makedirs(docs_dir, exist_ok=True)

    json_path = os.path.join(docs_dir, "swagger.json")
    yaml_path = os.path.join(docs_dir, "swagger.yaml")

    print(f"Saving Swagger spec to {json_path}...")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(spec_dict, f, indent=2, ensure_ascii=False)

    print(f"Saving Swagger spec to {yaml_path}...")
    # Configure YAML to not use aliases and to maintain formatting as much as possible
    with open(yaml_path, "w", encoding="utf-8") as f:
        yaml.safe_dump(spec_dict, f, default_flow_style=False, allow_unicode=True, sort_keys=False)

    print("Swagger documentation generated successfully!")

if __name__ == "__main__":
    generate_docs()
