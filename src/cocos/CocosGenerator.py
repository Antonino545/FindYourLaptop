import asyncio
import json
import os

from src.common import logger


def read_json(file_path):
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError, PermissionError) as e:
        logger.error(f"Error reading {file_path}: {e}")
    return {}


def get_properties(file_path):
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
                property_obj = {
                    "attribute": attribute,
                    "prob": score,
                    "column": column_str,
                    "index": 0
                }
                if score == 1:
                    list_rigid.append(property_obj)
                else:
                    list_typical.append(property_obj)
                column_counts[column_str] += 1

    return list_rigid, list_typical, len(data)


def identify_common_properties(head_typical, modifier_typical, head_rigid, modifier_rigid):
    """
    Indentify common properties between head and modifier, and separate unmatched properties.

    Args:
        head_typical (list): List of typical properties of head.
        modifier_typical (list): List of typical properties of modifier.
        head_rigid (list): List of rigid properties of head.
        modifier_rigid (list): List of rigid properties of modifier.
    returns:
        tuple: unique_head, unique_modifier, common_properties
        unique_head (list): List of uniche properties of head.
        unique_modifier (list): List of uniche properties of modifier.
        common_properties (list): List of common properties between head and modifier.
    """
    common_properties = []
    unique_head = []

    # Costruisci un dizionario per le proprietà tipiche del modificatore, indicizzato per (column, attribute)
    modifier_dict = {
        (prop["column"], prop["attribute"]): prop for prop in modifier_typical
    }

    # Verifica per ogni proprietà tipica del head se esiste una corrispondenza nel dizionario
    for head in head_typical:
        key = (head["column"], head["attribute"])
        if key in modifier_dict:
            mod = modifier_dict.pop(key)
            newprob = head["prob"] if head["prob"] == mod["prob"] else (head["prob"] + mod["prob"]) / 2
            common_properties.append({
                "attribute": head["attribute"],
                "prob": round(newprob, 2),
                "column": head["column"],
                "index": head["index"]
            })
        else:
            unique_head.append(head)

    # Le proprietà rimaste nel dizionario sono quelle non abbinate del modificatore
    unique_modifier = list(modifier_dict.values())

    # Escludi da unique_modifier quelle che appaiono anche nelle proprietà rigide di head
    unique_modifier = [
        mod for mod in unique_modifier
        if not any((rigid["column"], rigid["attribute"]) == (mod["column"], mod["attribute"]) for rigid in head_rigid)
    ]

    # Escludi da unique_head quelle che appaiono anche nelle proprietà rigide di modifier
    unique_head = [
        head for head in unique_head
        if not any(
            (rigid["column"], rigid["attribute"]) == (head["column"], head["attribute"]) for rigid in modifier_rigid)
    ]

    return unique_head, unique_modifier, common_properties


def create_cocos(head_file, modifier_file, output_dir='../../Data/COCOS'):
    head_name = os.path.splitext(os.path.basename(head_file))[0]
    modifier_name = os.path.splitext(os.path.basename(modifier_file))[0]

    head_rigid, head_typical, n_head = get_properties(head_file)
    modifier_rigid, modifier_typical, n_modifier = get_properties(modifier_file)
    # head_typical, modifier_typical, commonTypicalProperties = identify_common_properties(head_typical, modifier_typical,head_rigid, modifier_rigid)
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, f"{head_name}_{modifier_name}.txt")
    modifier_typical.sort(key=lambda x: x["column"])
    head_rigid.sort(key=lambda x: x["column"])
    modifier_rigid.sort(key=lambda x: x["column"])
    head_typical.sort(key=lambda x: x["column"])
    with open(output_file, "w", encoding='utf-8') as f:
        def write_section(title, content):
            f.write(f"#{title}\n")
            for key, value in content.items():
                f.write(f"{key} : {value}\n")
            f.write("\n")

        write_section("Title composizione", {"Title": f"{head_name}#{modifier_name}"})
        write_section("Concetto Principale", {"Head Concept Name": head_name, "Head Concept Count": n_head})
        write_section("Concetto Modificatore",
                      {"Modifier Concept Name": modifier_name, "Modifier Concept Count": n_modifier})
        # head_typical.extend(commonTypicalProperties)
        head_typical.sort(key=lambda x: x["column"])
        head_rigid.sort(key=lambda x: x["column"])
        modifier_typical.sort(key=lambda x: x["column"])
        modifier_rigid.sort(key=lambda x: x["column"])
        property_sections = [
            ("Head Rigid Properties", head_rigid, "head"),
            ("Head Typical Properties", head_typical, "T(head)"),
            ("Modifier Typical Properties", modifier_typical, "T(modifier)"),
            ("Modifier Rigid Properties", modifier_rigid, "modifier"),
        ]

        typical_index = 0

        for section_name, properties, prop_type in property_sections:
            f.write(f"#{section_name}\n")
            current_col = None
            for prop in properties:
                if prop["column"] != current_col:
                    f.write(f"Col: {prop['column']}\n")
                    current_col = prop["column"]
                if "Typical" in section_name:
                    f.write(
                        f"  {prop_type},(index:{typical_index}), {prop['attribute']}, (prob: {prop['prob']})\n")
                    typical_index += 1
                else:
                    f.write(f"  {prop_type}, {prop['attribute']}\n")
            f.write("\n")

    logger.info(f"Created COCOS prototype: {output_file}")


async def process_prototypes(prototype_dir: str) -> None:
    logger.info(f"Processing prototypes in {prototype_dir}")
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.json')]
    logger.info(f"Found {len(json_files)} Category files in {prototype_dir}")

    for i, file1 in enumerate(json_files, 1):
        for j, file2 in enumerate(json_files, 1):
            if file1 != file2:
                create_cocos(file1, file2)


def main():
    prototype_dir = '../../Data/Prototypes'
    asyncio.run(process_prototypes(prototype_dir))


def test():
    create_cocos('../../Data/Prototypes/Workstation.json',
                 '../../../Data/Prototypes/Chromebook.json')


if __name__ == '__main__':
    main()
