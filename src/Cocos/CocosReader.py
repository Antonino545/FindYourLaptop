import json
import logging
import os
import re

from Property import Property
from src.common import logger, checkfile_exist


# Configure logging

def parse_line(line: str, current_column= None):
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


def parse_concept(line, section_data):
    if line.startswith("Name :"):
        section_data["name"] = line.split(": ")[1].strip()
    elif line.startswith("Count :"):
        section_data["count"] = int(line.split(": ")[1].strip())

def parse_properties(line, section_data, column, property_type):
    if line.startswith(property_type):
        parts = line.split(", ")
        section_data.setdefault(column, []).append(parts[1])


def parse_typical_properties(line, column, target):
    prop = parse_line(line, column)
    if prop:
        target.setdefault(column, []).append(prop.to_dict(include_column=False))

def read_cocos(file_path: str):


    data = {
        "title": "",
        "head_concept": {"name": "", "count": 0, "rigid_properties": {}, "typical_properties": {}},
        "modifier_concept": {"name": "", "count": 0, "rigid_properties": {}, "typical_properties": {}}
    }

    if not checkfile_exist(file_path):
        with open(file_path, 'r', encoding='utf-8') as file:
            current_section = None
            current_column = None

            section_map = {
                "#Title composizione": "title",
                "#Concetto Principale": "head_concept",
                "#Concetto Modificatore": "modifier_concept",
                "#Modifier Rigid Properties": "modifier_rigid_properties",
                "#Head Rigid Properties": "head_rigid_properties",
                "#Modifier Typical Properties": "modifier_typical_properties",
                "#Head Typical Properties": "head_typical_properties"
            }

            for line in file:
                line = line.strip()
                if not line:
                    continue

                if line in section_map:
                    current_section = section_map[line]
                    continue

                if line.startswith("Col: "):
                    current_column = line.replace("Col: ", "")
                    continue

                try:
                    if current_section == "title" and line.startswith("Title :"):
                        data["title"] = line.split(" : ")[1].strip()
                    elif current_section in ["head_concept", "modifier_concept"]:
                        concept_data = data[current_section]
                        parse_concept(line, concept_data)
                    elif current_section in ["head_rigid_properties", "modifier_rigid_properties"]:
                        property_type = "head," if "head" in current_section else "modifier,"
                        concept_data = data["head_concept" if "head" in current_section else "modifier_concept"]["rigid_properties"]
                        parse_properties(line, concept_data, current_column, property_type)
                    elif current_section in ["head_typical_properties", "modifier_typical_properties"]:
                        concept_data = data["head_concept" if "head" in current_section else "modifier_concept"]["typical_properties"]
                        parse_typical_properties(line, current_column, concept_data)
                except Exception as parse_error:
                    logger.warning(f"Error parsing line: {line}. Error: {parse_error}")

    return data


if __name__ == '__main__':
    # Example Usage
    file_in = "../../Data/Cocos_prototype/Apple_Chromebook.txt"
    cocos_data = read_cocos(file_in)
    file_out = "cocos_data.json"

    # Write JSON data to a file with indentation
    with open(file_out, 'w') as file:
        json.dump(cocos_data, file, indent=4)
    print(f"Data successfully written to {file_out}")