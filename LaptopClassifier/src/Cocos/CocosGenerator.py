import json
import os
from typing import List, Tuple, Dict, Any

from LaptopClassifier.src.Property import Property
from LaptopClassifier.src.common import logger


def read_json(file_path: str) -> Dict[str, Any]:
    """
    Safely reads a JSON file and returns its content as a dictionary.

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


def get_properties(file_path: str, max_properties_per_column: int = 20) -> Tuple[List[Property], List[Property], int]:
    """
    Extracts properties from a JSON file and categorizes them into rigid and typical properties.

    Args:
        file_path (str): The path to the JSON file.
        max_properties_per_column (int): The maximum number of properties per column.

    Returns:
        Tuple[List[Property], List[Property], int]: A tuple containing lists of rigid and typical properties, and the number of categories.
    """
    data = read_json(file_path)
    if not data:
        return [], [], 0

    list_rigid, list_typical = [], []
    column_counts = {}

    for category_data in data.values():
        for column, column_properties in category_data.items():
            column_str = str(column)
            column_counts.setdefault(column_str, 0)

            for attribute, score in column_properties.items():
                if column_counts[column_str] >= max_properties_per_column:
                    break

                property_obj = Property(attribute, score, column_str, 0)
                if score == 1:
                    list_rigid.append(property_obj)
                else:
                    list_typical.append(property_obj)
                column_counts[column_str] += 1

    return list_rigid, list_typical, len(data)


def identify_common_properties(head_typical: List[Property], modifier_typical: List[Property]) -> Tuple[
    List[Property], List[Property], List[Property]]:
    """
    Identifies common properties between head and modifier typical properties.

    Args:
        head_typical (List[Property]): List of typical properties from the head concept.
        modifier_typical (List[Property]): List of typical properties from the modifier concept.

    Returns:
        Tuple[List[Property], List[Property], List[Property]]:
            - Updated head_typical without common properties.
            - Updated modifier_typical without common properties.
            - List of common properties.
    """
    common_properties = []
    unmatched_head = []
    unmatched_modifier = modifier_typical.copy()

    for head in head_typical:
        matched = False
        for modifier in unmatched_modifier:
            if head.column == modifier.column and head.attribute == modifier.attribute:

                if head.prob == modifier.prob:
                    newprob = head.prob
                elif head.prob == 0.9 and modifier.prob == 0.9:
                    newprob = 0.9
                else:
                    newprob = (head.prob + modifier.prob) / 2
                new_common = Property(

                    head.attribute,
                    round(newprob, 2),
                    head.column,
                    head.index

                )
                common_properties.append(new_common)
                unmatched_modifier.remove(modifier)
                matched = True
                break
        if not matched:
            unmatched_head.append(head)

    return unmatched_head, unmatched_modifier, common_properties


def create_cocos(head_file: str, modifier_file: str, output_dir: str = '../../../Data/COCOS') -> None:
    """
    Creates a COCOS prototype file by combining properties from two JSON files.

    Args:
        head_file (str): The path to the head JSON file.
        modifier_file (str): The path to the modifier JSON file.
        output_dir (str): The directory where the output file will be saved.
    """
    head_name = os.path.splitext(os.path.basename(head_file))[0]
    modifier_name = os.path.splitext(os.path.basename(modifier_file))[0]

    head_rigid, head_typical, n_head = get_properties(head_file)
    modifier_rigid, modifier_typical, n_modifier = get_properties(modifier_file)
    head_typical, modifier_typical, commonTypicalProperties = identify_common_properties(head_typical, modifier_typical)
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, f"{head_name}_{modifier_name}.txt")
    modifier_typical.sort(key=lambda x: x.column)
    head_rigid.sort(key=lambda x: x.column)
    modifier_rigid.sort(key=lambda x: x.column)
    head_typical.sort(key=lambda x: x.column)
    with open(output_file, "w", encoding='utf-8') as f:
        def write_section(title: str, content: Dict[str, Any]):
            """
            Writes a section to the output file.

            Args:
                title (str): The title of the section.
                content (Dict[str, Any]): The content of the section.
            """
            f.write(f"#{title}\n")
            for key, value in content.items():
                f.write(f"{key} : {value}\n")
            f.write("\n")

        write_section("Title composizione", {"Title": f"{head_name}#{modifier_name}"})
        write_section("Concetto Principale", {"Head Concept Name": head_name, "Head Concept Count": n_head})
        write_section("Concetto Modificatore",
                      {"Modifier Concept Name": modifier_name, "Modifier Concept Count": n_modifier})
        # unifica le due liste di proprietà head e common
        head_typical.extend(commonTypicalProperties)
        head_typical.sort(key=lambda x: x.column)
        head_rigid.sort(key=lambda x: x.column)
        modifier_typical.sort(key=lambda x: x.column)
        modifier_rigid.sort(key=lambda x: x.column)
        property_sections = [
            ("Head Rigid Properties", head_rigid, "head"),
            ("Head Typical Properties", head_typical, "T(head)"),
            ("Modifier Typical Properties", modifier_typical, "T(modifier)"),
            ("Modifier Rigid Properties", modifier_rigid, "modifier"),

        ]

        typical_index = 0  # Initialize the index for typical properties

        for section_name, properties, prop_type in property_sections:
            f.write(f"#{section_name}\n")
            current_col = None
            for prop in properties:
                if prop.column != current_col:
                    f.write(f"Col: {prop.column}\n")
                    current_col = prop.column
                if "Typical" in section_name:
                    f.write(
                        f"  {prop_type},(index:{typical_index}), {prop.to_string(include_column=False, include_prob=prop.prob != 1)}\n")
                    typical_index += 1
                else:
                    f.write(f"  {prop_type}, {prop.to_string(include_column=False, include_prob=prop.prob != 1)}\n")
            f.write("\n")

    logger.info(f"Created COCOS prototype: {output_file}")


def process_prototypes(prototype_dir: str) -> None:
    """
    Processes all JSON files in a directory to create COCOS prototypes.

    Args:
        prototype_dir (str): The directory containing the JSON files.
    """
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.json')]
    logger.info(f"Found {len(json_files)} JSON files in {prototype_dir}")

    for i, file1 in enumerate(json_files, 1):
        for j, file2 in enumerate(json_files, 1):
            if file1 != file2:
                create_cocos(file1, file2)
                logger.info(f"Processing combination {i}-{j}")


def main():
    """
    Main function to process prototypes.
    """
    prototype_dir = '../../../Data/Prototypes'
    process_prototypes(prototype_dir)


def test():
    create_cocos('../../../Data/Prototypes/Workstation.json',
                 '../../../Data/Prototypes/Education.json')


if __name__ == '__main__':
    test()
    # test()
