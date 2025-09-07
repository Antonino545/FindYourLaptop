import os
import json

from src.common import logger



def read_cocos_file(file_path: str):
    data = {}
    # Validate file existence
    if not os.path.exists(file_path):
        logger.error(f"File not found: {file_path}")
        return data

    try:
        with open(file_path, 'r', encoding='utf-8') as file:
            data = json.load(file)  # Correct method to read JSON
    except (json.JSONDecodeError, PermissionError) as e:
        logger.error(f"Error reading {file_path}: {e}")

    return data


# The following code is used to read a cocos and read the scene information from it and filter out zero-valued properties.
def read_cocos_with_scene(file_path: str) -> dict | None:
    """
    Read and parse a cocos file with scene information, filtering out zero-valued properties.

    Args:
        file_path (str): Path to the cocos file.

    Returns:
        dict | None: Parsed cocos data with filtered properties, or None if consistency check fails.
    """
    try:
        # Read base cocos data
        data = read_cocos_file(file_path)

        scene = data.get("scene")
        consistency = data.get("consistency")
        if not consistency or scene is None:
            return None

        # Filter out properties with zero values
        filter_zero_value_properties(data, scene)

        return data

    except FileNotFoundError:
        raise FileNotFoundError(f"File not found: {file_path}")
    except Exception as e:
        raise RuntimeError(f"Error processing cocos file: {e}")


def filter_zero_value_properties(data: dict, scene: list[str]) -> None:
    """
    Filter out zero-valued properties from the cocos data based on the scene information.
    Args:
        data: The cocos data to filter.
        scene: The scene information to use for filtering.

    Returns:
        None: The function modifies the data in place.
    """
    concepts = ['head_concept', 'modifier_concept']
    for concept in concepts:
        if concept not in data:
            continue

        prop_types = data[concept].get('typical_properties', {})
        for column, properties in prop_types.items():
            if not properties:
                continue

            # Remove properties where scene[index] == '0'
            data[concept]['typical_properties'][column] = [
                prop for prop in properties
                if prop.get('index') is not None and 0 <= prop['index'] < len(scene) and scene[prop['index']] != '0'
            ]


if __name__ == '__main__':
    # Example Usage
    file_path = "../../../data/cocos/Everyday_Gaming.json"
    cocos_data = read_cocos_with_scene(file_path)
    print(cocos_data)
