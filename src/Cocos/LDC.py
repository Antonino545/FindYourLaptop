import logging
import os

from src.Cocos.CocosReader import read_cocos_file
from src.Ontology.CreateOntology import ManageOntology
from src.common import logger


def checkCoinsistenty(typical,rigid,scene):
    typicalont = []
    rigidont = []
    for typical in typical:
        if typical[3] == '+':
            typicalont.append((typical[0], typical[1], typical[2]))
        else:
            typicalont.append((typical[0], f'-{typical[1]}', typical[2]))
    for rigid in rigid:
        if rigid[2] == '+':
            rigidont.append((rigid[0], rigid[1]))
        else:
            rigidont.append((rigid[0], f'-{rigid[1]}'))
    x = ManageOntology(typical, rigid, scene)
    consistency = x.is_consistent()
    print(consistency)
    return consistency

def extract_attributes(combined):
    typical_attributes = []
    rigid_attributes = []

    for concept in ['head_concept', 'modifier_concept']:
        typical_props = combined[concept]['typical_properties']
        for col, attrs in typical_props.items():
            for attr in attrs:
                prefix = '-' if attr['attribute'].startswith('-') else '+'
                typical_attributes.append((f"{col}:{attr['attribute'].lstrip('-')}", 1 - attr['prob'] if prefix == '-' else attr['prob'], concept == 'head_concept', prefix))

        rigid_props = combined[concept]['rigid_properties']
        for col, attrs in rigid_props.items():
            for attr in attrs:
                prefix = '-' if attr.startswith('-') else '+'
                rigid_attributes.append((f"{col}:{attr.lstrip('-')}", concept == 'head_concept', prefix))

    return typical_attributes, rigid_attributes


def check_conflicts(typical_attributes, rigid_attributes):
    conflicts = []
    seen = set()

    for r in rigid_attributes:
        for t in typical_attributes:
            if r[0].split(':')[0] == t[0].split(':')[0] and r[0].split(':')[1] != t[0].split(':')[1]:
                conflict_pair = [(r[0], 'R', r[1]), (t[0], 'T', t[1])]
                conflicts.append(conflict_pair)

    for r1 in rigid_attributes:
        for r2 in rigid_attributes:
            if r1 != r2 and r1[0].split(':')[0] == r2[0].split(':')[0] and r1[0].split(':')[1] != r2[0].split(':')[1]:
                conflict_pair = tuple(sorted([(r1[0], 'R', r1[1]), (r2[0], 'R', r2[1])]))
                if conflict_pair not in seen:
                    conflicts.append( conflict_pair)
                    seen.add(conflict_pair)

    return conflicts





def read_all_json_files(prototype_dir):
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.json')]
    logger.info(f"Found {len(json_files)} JSON files in {prototype_dir}")

    for file in json_files:
        extract_attributes(read_cocos_file(file))

def laptop(cocs):
    typical_attributes, rigid_attributes = extract_attributes(cocs)
    conflicts = check_conflicts(typical_attributes, rigid_attributes)
    print("Typical Attributes:", typical_attributes)
    print("Rigid Attributes:", rigid_attributes)
    print("Conflicts:", conflicts)

    stop = 0  # Initialize stop to 0
    for conflict in conflicts:
        # Check if both items in the conflict are rigid attributes ('R')
        if all(item[1] == 'R' for item in conflict):
            # Extract the conflicting column and values
            column = conflict[0][0].split(':')[0]  # Extract the column name
            value1 = conflict[0][0].split(':')[1]  # First conflicting value
            value2 = conflict[1][0].split(':')[1]  # Second conflicting value
            print(f"Conflict found in column '{column}' between '{value1}' and '{value2}'")
            stop += 1


    print("Stop:", stop)
    if stop == 0:
        print("Ontology has conflicts between a rigid and a typical attribute")
        print(conflicts)
        print(f"Conflict number: {len(conflicts)}")

        print("Ontology is consistent")
    else:
        print("Ontology has conflicts between rigid attributes")
        return -1


def convert_to_ontology(typical_attributes, rigid_attributes):
    typicalont = []
    rigidont = []
    for typical in typical_attributes:
        if typical[3] == '+':
            typicalont.append((typical[0], typical[1], typical[2]))
        else:
            typicalont.append((typical[0], f'-{typical[1]}', typical[2]))
    for rigid in rigid_attributes:
        if rigid[2] == '+':
            rigidont.append((rigid[0], rigid[1]))
        else:
            rigidont.append((rigid[0], f'-{rigid[1]}'))
    return typicalont, rigidont


if __name__ == '__main__':
    laptop((read_cocos_file("../../Data/COCOS/Apple_Gaming.txt")))

