import json
import os
from typing import List, Tuple, Dict
from Property import Property  # Assuming Property class is defined in a separate file


def get_properties(file_path: str, max_properties_per_column: int = 8) -> Tuple[List[Property], List[Property], int]:
    """
    Read properties from a JSON file with improved error handling and type hints.

    Args:
        file_path (str): Path to the JSON file
        max_properties_per_column (int, optional): Maximum number of properties per column. Defaults to 8.

    Returns:
        Tuple containing lists of rigid and typical properties, and total number of entries
    """
    list_rigid: List[Property] = []
    list_typical: List[Property] = []

    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)

        column_counts: Dict[str, int] = {}

        for category, category_data in data.items():
            for column, column_properties in category_data.items():
                column_str = str(column)

                # Initialize counter for the current column
                column_counts.setdefault(column_str, 0)

                for attribute, score in column_properties.items():
                    # Stop adding properties if column limit is reached
                    if column_counts[column_str] >= max_properties_per_column:
                        break

                    property_obj = Property(
                        attribute,
                        score,
                        column_str
                    )
                    if score == 1:
                        list_rigid.append(property_obj)
                    else:
                        list_typical.append(property_obj)

                    column_counts[column_str] += 1

        return list_rigid, list_typical, len(data)

    except FileNotFoundError:
        print(f"Error: File not found - {file_path}")
        return [], [], 0
    except json.JSONDecodeError:
        print(f"Error: Invalid JSON in file - {file_path}")
        return [], [], 0


def create_file_for_cocos(head_file: str, modifier_file: str) -> None:
    """
    Create a COCOS prototype file by combining properties from two JSON files.

    Args:
        head_file (str): Path to the head concept JSON file
        modifier_file (str): Path to the modifier concept JSON file
    """
    # Remove .json extension for naming
    head_name = os.path.splitext(os.path.basename(head_file))[0]
    modifier_name = os.path.splitext(os.path.basename(modifier_file))[0]

    # Retrieve properties
    list_head_rigid, list_head_typical, n_head = get_properties(head_file)
    list_modifier_rigid, list_modifier_typical, n_modifier = get_properties(modifier_file)

    print(f'Creating file for COCOS: {head_name}, {modifier_name}')

    # Ensure output directory exists
    os.makedirs('Cocos_prototype', exist_ok=True)
    output_file = f"Cocos_prototype/{head_name}_{modifier_name}.txt"

    with open(output_file, "w", encoding='utf-8') as f:
        # Write title and concept information
        f.write(f"#Title composizione\n")
        f.write(f"Title : {head_name}#{modifier_name}\n\n")

        f.write("#Concetto Principale\n")
        f.write(f"Head Concept Name : {head_name}\n")
        f.write(f"Head Concept Count : {n_head}\n\n")

        f.write("#Concetto Modificatore\n")
        f.write(f"Modifier Concept Name : {modifier_name}\n")
        f.write(f"Modifier Concept Count : {n_modifier}\n\n")

        # Helper function to write properties with column headers
        def write_properties_with_headers(f, properties, property_type):
            previous_col = None
            for prop in properties:
                if prop.Column != previous_col:
                    f.write(f"Col: {prop.Column}\n")
                    previous_col = prop.Column
                if prop.prob == 1:
                    f.write(f"  {property_type}, {prop.tostringNoColumnNOProb()}\n")
                else:
                    f.write(f"  {property_type}, {prop.tostringNoColumn()}\n")
            f.write("\n")

        # Write properties for head and modifier
        f.write("#Head Rigid Properties\n")
        write_properties_with_headers(f, list_head_rigid, "head")

        f.write("#Modifier Rigid Properties\n")
        write_properties_with_headers(f, list_modifier_rigid, "modifier")

        f.write("#Modifier Typical Properties\n")
        write_properties_with_headers(f, list_modifier_typical, "T(modifier)")

        f.write("#Head Typical Properties\n")
        write_properties_with_headers(f, list_head_typical, "T(head)")


def main():
    """
    Main function to process all JSON files in the prototype directory
    """
    prototype_dir = '../prototype_laptop/Laptop_category_prototypes'
    print(f"Processing prototypes in directory: {prototype_dir}")
    # Find all JSON files
    json_files = [
        os.path.join(prototype_dir, file)
        for file in os.listdir(prototype_dir)
        if file.endswith('.json')
    ]
    print(f"Found {len(json_files)} JSON files")
    print('Creating COCOS prototype files...')
    # Generate COCOS prototype files for all combinations
    for file1 in json_files:
        for file2 in json_files:
            if file1 != file2:
                create_file_for_cocos(file1, file2)


if __name__ == '__main__':
    main()