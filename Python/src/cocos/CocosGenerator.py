import json
import os
import itertools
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
        return {}, {}, 0

    rigid_props = {}
    typical_props = {}
    for category_data in data.values():
        for column, column_properties in category_data.items():
            for attribute, score in column_properties.items():
                if score == 1:
                    rigid_props.setdefault(column, []).append(attribute)
                else:
                    typical_props.setdefault(column, []).append({
                        "attribute": attribute,
                        "prob": score,
                        "column": column
                    })

    total_count = len(data)
    return rigid_props, typical_props, total_count

def create_cocos_json(head_file, modifier_file, output_dir='../../../data/cocos'):
    head_name = os.path.splitext(os.path.basename(head_file))[0]
    modifier_name = os.path.splitext(os.path.basename(modifier_file))[0]

    head_rigid, head_typical, n_head = get_properties(head_file)
    modifier_rigid, modifier_typical, n_modifier = get_properties(modifier_file)

    # Add an index to typical properties
    index_counter = 0
    for props in [head_typical, modifier_typical]:
        for column, items in props.items():
            for item in items:
                item["index"] = index_counter
                index_counter += 1

    cocos_json = {
        "title": f"{head_name}#{modifier_name}",
        "head_concept": {
            "name": head_name,
            "count": n_head,
            "rigid_properties": head_rigid,
            "typical_properties": head_typical
        },
        "modifier_concept": {
            "name": modifier_name,
            "count": n_modifier,
            "rigid_properties": modifier_rigid,
            "typical_properties": modifier_typical
        }
    }

    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, f"{head_name}_{modifier_name}.json")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(cocos_json, f, indent=4)

    logger.info(f"Created cocos JSON prototype: {output_file}")
    return cocos_json

def process_prototypes(prototype_dir: str, output_dir: str = '../../../data/cocos') -> None:
    logger.info(f"Processing prototypes in {prototype_dir}")
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in sorted(os.listdir(prototype_dir)) if file.endswith('.json')]
    logger.info(f"Found {len(json_files)} Category files in {prototype_dir}")

    # Generate all ordered pairs of prototypes cleanly using itertools.permutations
    for file1, file2 in itertools.permutations(json_files, 2):
        create_cocos_json(file1, file2, output_dir)

def main():
    prototype_dir = '../../../data/prototypes'
    process_prototypes(prototype_dir)

def test():
    result = create_cocos_json('../../../data/prototypes/Creative.json', '../../../data/prototypes/Gaming.json')
    print(json.dumps(result, indent=4))

if __name__ == '__main__':
    main()
