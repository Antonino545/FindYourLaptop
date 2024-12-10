import json
import logging
import os
import re
from src.Property import Property
# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s: %(message)s'
)
logger = logging.getLogger(__name__)


def parse_property_line(line: str, current_column= None):
    """
    Parse a property line with advanced regex matching.

    Example lines to parse:
    - T(head), intel-hd-graphics, (prob: 0.88)
    - Some attributes, (prob: 0.75)
    """
    # Regex to match different property line formats
    property_pattern = re.compile(
        r'^(?:T\(head\)|T\(modifier\))?,\s*(.+?),\s*\(prob:\s*(\d+\.?\d*)\)'
    )

    match = property_pattern.match(line)
    if match:
        try:
            attribute = match.group(1).strip()
            prob = float(match.group(2))
            return Property(
                attribute=attribute,
                prob=prob,
                column=current_column or "unknown"
            )
        except (ValueError, IndexError) as e:
            logger.warning(f"Error parsing property line: {line}. Error: {e}")

    return None


def read_cocos_file(file_path: str) :
    """
    Read and parse a COCOS file with improved error handling and structure.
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

                            target[current_column].append(prop.to_dict(include_column=False))

                except Exception as parse_error:
                    logger.warning(f"Error parsing line: {line}. Error: {parse_error}")

    except IOError as file_error:
        logger.error(f"Error reading file {file_path}: {file_error}")
        return data

    return data
if __name__ == '__main__':
    # Example Usage
    file_path = "../../Data/Cocos_prototype/Apple_Chromebook.txt"
    cocos_data = read_cocos_file(file_path)
    file_pat = "cocos_data.json"

    # Write JSON data to a file with indentation
    with open(file_pat, 'w') as file:
        json.dump(cocos_data, file, indent=4)
    print(f"Data successfully written to {file_pat}")