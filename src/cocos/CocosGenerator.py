import asyncio
import json
import os
from typing import List, Tuple, Dict, Any

from src.common import logger


def read_json(file_path: str) -> Dict[str, Any]:
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError, PermissionError) as e:
        logger.error(f"Error reading {file_path}: {e}")
    return {}


def get_properties(file_path: str) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], int]:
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
    common_properties = []
    unmatched_head = []
    unmatched_modifier = modifier_typical.copy()

    for head in head_typical:
        matched = False
        for modifier in unmatched_modifier:
            if head["column"] == modifier["column"] and head["attribute"] == modifier["attribute"]:
                newprob = head["prob"] if head["prob"] == modifier["prob"] else (head["prob"] + modifier["prob"]) / 2
                common_properties.append({
                    "attribute": head["attribute"],
                    "prob": round(newprob, 2),
                    "column": head["column"],
                    "index": head["index"]
                })
                unmatched_modifier.remove(modifier)
                matched = True
                break
        if not matched:
            unmatched_head.append(head)
    unmatched_modifier = [mod for mod in unmatched_modifier if not any(
        rigidhead["column"] == mod["column"] and rigidhead["attribute"] == mod["attribute"] for rigidhead in
        head_rigid)]
    unmatched_head = [head for head in unmatched_head if not any(
        rigidmodifier["column"] == head["column"] and rigidmodifier["attribute"] == head["attribute"] for rigidmodifier
        in
        modifier_rigid)]

    return unmatched_head, unmatched_modifier, common_properties


def create_cocos(head_file: str, modifier_file: str, output_dir: str = '../../Data/COCOS') -> None:
    head_name = os.path.splitext(os.path.basename(head_file))[0]
    modifier_name = os.path.splitext(os.path.basename(modifier_file))[0]

    head_rigid, head_typical, n_head = get_properties(head_file)
    modifier_rigid, modifier_typical, n_modifier = get_properties(modifier_file)
    head_typical, modifier_typical, commonTypicalProperties = identify_common_properties(head_typical, modifier_typical,
                                                                                         head_rigid, modifier_rigid)
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, f"{head_name}_{modifier_name}.txt")
    modifier_typical.sort(key=lambda x: x["column"])
    head_rigid.sort(key=lambda x: x["column"])
    modifier_rigid.sort(key=lambda x: x["column"])
    head_typical.sort(key=lambda x: x["column"])
    with open(output_file, "w", encoding='utf-8') as f:
        def write_section(title: str, content: Dict[str, Any]):
            f.write(f"#{title}\n")
            for key, value in content.items():
                f.write(f"{key} : {value}\n")
            f.write("\n")

        write_section("Title composizione", {"Title": f"{head_name}#{modifier_name}"})
        write_section("Concetto Principale", {"Head Concept Name": head_name, "Head Concept Count": n_head})
        write_section("Concetto Modificatore",
                      {"Modifier Concept Name": modifier_name, "Modifier Concept Count": n_modifier})
        head_typical.extend(commonTypicalProperties)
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
