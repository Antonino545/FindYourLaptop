import json
import logging
from typing import Dict, Any

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)

def read_cocos_file(file_path: str) -> Dict[str, Any]:
    """
    Reads a COCOS prototype JSON file and returns its content as a dictionary.

    Args:
        file_path (str): The path to the JSON file.

    Returns:
        Dict[str, Any]: The content of the JSON file as a dictionary.
    """
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError, PermissionError) as e:
        logger.error(f"Error reading {file_path}: {e}")
    return {}

if __name__ == '__main__':
    # Example usage
    file_path = 'Cocos_prototype/Apple_Chromebook.json'
    cocos_data = read_cocos_file(file_path)
    print(cocos_data)