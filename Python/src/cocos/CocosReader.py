import os
import re

from Python.src.common import logger


def parse_property_line(line: str, current_column=None):
    """
    Parse a property line with advanced regex matching.

    Example lines to parse:
    - T(head), intel-hd-graphics, (prob: 0.88)
    - T(modifier), (index:57), i7-8650u, (prob: 0.64)

    Parameters:
        line (str): The property line to parse.
        current_column (str, optional): The current column name. Defaults to "unknown".

    Returns:
        dict: Parsed property object or None if parsing fails.
    """
    # Updated regex to match optional (index:X) and T() patterns
    property_pattern = re.compile(
        r'^(?:T\((\w+)\))?,\s*(?:\(index:(\d+)\),\s*)?(.+?),\s*\(prob:\s*(\d+\.?\d*)\)'
    )

    match = property_pattern.match(line)
    if match:
        try:
            # Extract groups from the regex match
            index = int(match.group(2)) if match.group(2) else None  # e.g., 57
            attribute = match.group(3).strip()  # e.g., "i7-8650u"
            prob = float(match.group(4))  # e.g., 0.64

            # Return the parsed property as a dictionary
            return {
                "attribute": attribute,
                "prob": prob,
                "column": current_column or "unknown",
                "index": index
            }
        except (ValueError, IndexError) as e:
            logger.warning(f"Error parsing property line: {line}. Error: {e}")

    # Return None if parsing fails
    return None


def read_cocos_file(file_path: str):
    """
    Read and parse a cocos file.
    Args:
        file_path: The path to the cocos file.

    Returns:
        data: The parsed cocos data.
    """
    # Initialize data structure with clear default values
    data = {
        "title": "",
        "head_concept": {
            "name": "",
            "count": 0,
            "rigid_properties": {},
            "typical_properties": {}
        },
        "modifier_concept": {
            "name": "",
            "count": 0,
            "rigid_properties": {},
            "typical_properties": {}
        }
    }

    # Validate file existence
    if not os.path.exists(file_path):
        logger.error(f"File not found: {file_path}")
        return data

    try:
        with open(file_path, 'r', encoding='utf-8') as file:
            current_section = None
            current_column = None

            for line in file:
                line = line.strip()

                # Skip empty lines
                if not line:
                    continue

                # Section detection
                section_map = {
                    "#Title composizione": "title",
                    "#Concetto Principale": "head_concept",
                    "#Concetto Modificatore": "modifier_concept",
                    "#Modifier Rigid Properties": "modifier_rigid_properties",
                    "#Head Rigid Properties": "head_rigid_properties",
                    "#Modifier Typical Properties": "modifier_typical_properties",
                    "#Head Typical Properties": "head_typical_properties"
                }

                if line in section_map:
                    current_section = section_map[line]
                    continue

                # Column detection
                if line.startswith("Col: "):
                    current_column = line.replace("Col: ", "")
                    continue

                # Parse content based on current section
                try:
                    if current_section == "title" and line.startswith("Title :"):
                        data["title"] = line.split(" : ")[1].strip()

                    elif current_section == "head_concept":
                        if line.startswith("Head Concept Name :"):
                            data["head_concept"]["name"] = line.split(": ")[1].strip()
                        elif line.startswith("Head Concept Count :"):
                            data["head_concept"]["count"] = int(line.split(": ")[1].strip())

                    elif current_section == "modifier_concept":
                        if line.startswith("Modifier Concept Name :"):
                            data["modifier_concept"]["name"] = line.split(": ")[1].strip()
                        elif line.startswith("Modifier Concept Count :"):
                            data["modifier_concept"]["count"] = int(line.split(": ")[1].strip())

                    elif current_section == "head_rigid_properties":
                        if line.startswith("head,"):
                            parts = line.split(", ")
                            if current_column not in data["head_concept"]["rigid_properties"]:
                                data["head_concept"]["rigid_properties"][current_column] = []
                            data["head_concept"]["rigid_properties"][current_column].append(parts[1])

                    elif current_section == "modifier_rigid_properties":
                        if line.startswith("modifier,"):
                            parts = line.split(", ")
                            if current_column not in data["modifier_concept"]["rigid_properties"]:
                                data["modifier_concept"]["rigid_properties"][current_column] = []
                            data["modifier_concept"]["rigid_properties"][current_column].append(parts[1])

                    elif current_section in ["modifier_typical_properties", "head_typical_properties"]:
                        # Use the new parsing function for typical properties
                        prop = parse_property_line(line, current_column)
                        if prop:
                            target = (
                                data["modifier_concept"]["typical_properties"]
                                if current_section == "modifier_typical_properties"
                                else data["head_concept"]["typical_properties"]
                            )

                            if current_column not in target:
                                target[current_column] = []

                            target[current_column].append(prop)

                except Exception as parse_error:
                    logger.warning(f"Error parsing line: {line}. Error: {parse_error}")

    except IOError as file_error:
        logger.error(f"Error reading file {file_path}: {file_error}")
        return data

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

        # Parse scene information
        scene = parse_scene_from_file(file_path)
        if scene is None:
            return None

        # Filter out properties with zero values
        filter_zero_value_properties(data, scene)

        return data

    except FileNotFoundError:
        raise FileNotFoundError(f"File not found: {file_path}")
    except Exception as e:
        raise RuntimeError(f"Error processing cocos file: {e}")


def parse_scene_from_file(file_path: str) -> list[str] | None:
    """
    Parse the scene information from a cocos file.
    Args:
        file_path: The path to the cocos file.

    Returns:
        data: The parsed scene information.
    """
    with open(file_path, 'r', encoding='utf-8') as file:
        for line in file:
            line = line.strip()

            if line.startswith("Consistency check result:") and "False" in line:
                return None

            if line.startswith("Scene:"):
                try:
                    scene_values = line.split(": [")[1].replace("]", "").strip()
                    return [str(value.strip("'")) for value in scene_values.split(", ")]
                except (IndexError, ValueError) as e:
                    raise ValueError(f"Invalid scene format: {line}") from e
    return []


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

            property_index = properties[0].get('index')
            if property_index is not None and 0 <= property_index < len(scene):
                if scene[property_index] == '0':
                    data[concept]['typical_properties'][column] = []


if __name__ == '__main__':
    # Example Usage
    file_path = "../../data/cocos/Apple_Gaming.txt"
    cocos_data = read_cocos_with_scene(file_path)
    print(cocos_data)
