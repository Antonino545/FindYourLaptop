import asyncio
import json
import os
from Python.src.common import logger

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
                property_obj = {"attribute": attribute, "prob": score, "column": column_str, "index": 0}
                (list_rigid if score == 1 else list_typical).append(property_obj)
                column_counts[column_str] += 1

    return list_rigid, list_typical, len(data)

def create_cocos(head_file, modifier_file, output_dir='../../../data/cocos'):
    head_name = os.path.splitext(os.path.basename(head_file))[0]
    modifier_name = os.path.splitext(os.path.basename(modifier_file))[0]

    head_rigid, head_typical, n_head = get_properties(head_file)
    modifier_rigid, modifier_typical, n_modifier = get_properties(modifier_file)
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, f"{head_name}_{modifier_name}.txt")

    with open(output_file, "w", encoding='utf-8') as f:
        def write_section(title, content):
            f.write(f"#{title}\n")
            for key, value in content.items():
                f.write(f"{key} : {value}\n")
            f.write("\n")

        write_section("Title composizione", {"Title": f"{head_name}#{modifier_name}"})
        write_section("Concetto Principale", {"Head Concept Name": head_name, "Head Concept Count": n_head})
        write_section("Concetto Modificatore", {"Modifier Concept Name": modifier_name, "Modifier Concept Count": n_modifier})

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
                    f.write(f"  {prop_type},(index:{typical_index}), {prop['attribute']}, (prob: {prop['prob']})\n")
                    typical_index += 1
                else:
                    f.write(f"  {prop_type}, {prop['attribute']}\n")
            f.write("\n")

    logger.info(f"Created cocos prototype: {output_file}")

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
    prototype_dir = '../../../data/prototypes'
    asyncio.run(process_prototypes(prototype_dir))

def test():
    create_cocos('../../../data/prototypes/Workstation.json', '../../../data/prototypes/Chromebook.json')

if __name__ == '__main__':
    main()