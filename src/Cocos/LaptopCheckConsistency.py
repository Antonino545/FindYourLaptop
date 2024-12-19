"""
Analyzes and verifies consistency of ontological attributes in COCOS files.
Handles typical (probabilistic) and rigid (definite) properties.
"""

import os
from typing import List, Dict, Tuple, Any
from src.Cocos.CocosReader import read_cocos_file
from src.Onto.ManageOntology import ManageOntology
from src.common import logger


def extract_attributes(combined: Dict[str, Any]) -> Tuple[List[Tuple], List[Tuple]]:
    """
    Extracts typical and rigid attributes from concept data.
    Returns (typical_attributes, rigid_attributes) tuple.
    """
    typical_attributes, rigid_attributes = [], []
    index = 0

    for concept in ['head_concept', 'modifier_concept']:
        # Process typical properties
        for col, attrs in combined[concept]['typical_properties'].items():
            for attr in attrs:
                prefix = '-' if attr['attribute'].startswith('-') else '+'
                prob = 1 - attr['prob'] if prefix == '-' else attr['prob']

                typical_attributes.append((
                    index,
                    f"{col}:{attr['attribute']}",
                    prob,
                    concept == 'head_concept',
                    prefix
                ))
                index += 1

        # Process rigid properties
        for col, attrs in combined[concept]['rigid_properties'].items():
            for attr in attrs:
                prefix = '-' if attr.startswith('-') else '+'
                rigid_attributes.append((
                    f"{col}:{attr}",
                    concept == 'head_concept',
                    prefix
                ))

    return typical_attributes, rigid_attributes


def check_conflicts(typical_attributes: List[Tuple], rigid_attributes: List[Tuple]) -> Dict[str, Dict[Tuple, List[Tuple]]]:
    """
    Identifies conflicts between typical and rigid attributes.
    Returns dictionary of conflicts by attribute name.
    """
    conflicts = {}

    # Check rigid-rigid conflicts
    for r1 in rigid_attributes:
        for r2 in rigid_attributes:
            if (r1[0].split(':')[0] == r2[0].split(':')[0] and
                    r1[0].split(':')[1] != r2[0].split(':')[1] and
                    r1[0] != r2[0]):
                attr_name = r1[0].split(':')[0]
                pair1 = ('R', r1[0].split(':')[1], r1[2])
                pair2 = ('R', r2[0].split(':')[1], r2[2])
                conflicts.setdefault(attr_name, {}).setdefault(pair1, []).append(pair2)

    # Check rigid-typical conflicts
    for t1 in typical_attributes:
        for r1 in rigid_attributes:
            if (t1[1].split(':')[0] == r1[0].split(':')[0] and
                    t1[1].split(':')[1] != r1[0].split(':')[1] and
                    t1[3] != r1[1]):
                attr_name = t1[1].split(':')[0]
                rigid_pair = ('R', r1[0].split(':')[1], r1[1], r1[2])
                typical_pair = ('T', t1[0], t1[1].split(':')[1], t1[2], t1[3])
                conflicts.setdefault(attr_name, {}).setdefault(rigid_pair, []).append(typical_pair)

    return conflicts


def check_consistency(typical: List[Tuple], rigid: List[Tuple], scene: List[str]) -> bool:
    """
    Verifies ontology consistency using ManageOntology.
    Returns True if consistent.
    """
    ontology_manager = ManageOntology(typical, rigid, scene)
    consistency = ontology_manager.is_consistent()
    ontology_manager.save("Prova.owl")
    return consistency


def convert_to_ontology(typical_attributes: List[Tuple], rigid_attributes: List[Tuple]) -> Tuple[List[Tuple], List[Tuple]]:
    """
    Converts attributes to ontology format.
    Returns (typical_ontology, rigid_ontology) tuple.
    """
    typical_ontology = []
    rigid_ontology = []
    for attr in typical_attributes:
        col, name = attr[1].split(':')
        if attr[4] == '+':
            typical_ontology.append((f'{col}:{name}', attr[2], attr[3]))
        else:
            typical_ontology.append((f'{col}:-{name}', attr[2], attr[3]))

    for attr in rigid_attributes:

        if attr[2] == '+':

            rigid_ontology.append((attr[0], attr[1]))
        else:
            col, name = attr[0].split(':')
            rigid_ontology.append((f'{col}:-{name}', attr[1]))

    return typical_ontology, rigid_ontology


def laptop_check_consistency(cocs: Dict[str, Any],name) -> None:
    """
    Checks consistency of laptop concept attributes.
    Prints results and handles conflicts.
    """

    typical_attributes, rigid_attributes = extract_attributes(cocs)
    conflicts = check_conflicts(typical_attributes, rigid_attributes)
    zero_attributes = []
    stop_processing = False
    scene=[]
    for col in conflicts:
        print(f"Checking conflicts for column: {col}")
        for p1 in conflicts[col]:
            if p1[0] == 'R':
                if stop_processing:
                    break
                for p2 in conflicts[col][p1]:
                    if p2[0] == 'R':
                        print(f"    Conflict between rigid properties: {p1}, {p2}")
                        stop_processing = True
                        break
                    print(f"    Conflict between rigid and typical properties: {p1}, {p2}")
                    zero_attributes.append(p2[1])
            else:
                print("The property is typical")

    if not stop_processing:
        typical_ontology, rigid_ontology = convert_to_ontology(typical_attributes, rigid_attributes)
        scene = ['0' if t1[0] in zero_attributes else '1' for t1 in typical_attributes]
        print("-"*100)
        print(f"Result of COCOS {name} consistency check:")
        print("Attributes to set to zero:")
        print(f"    {zero_attributes}")
        print("Typical Properties:")
        print(f"    {typical_ontology}")
        print("Rigid Properties:")
        print(f"    {rigid_ontology}")
        print("Scene:")
        print(f"    {scene}")
        print("Consistency check result:",check_consistency(typical_ontology, rigid_ontology, scene))
        print("-" * 100)

    else:
        print("COCOS is not consistent - conflicts exist between rigid properties")
    save_scene_for_ontology(scene,name)


def read_all_json_files(prototype_dir: str) -> None:
    """
    Processes all JSON files in a directory.
    """
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [f for f in os.listdir(prototype_dir) if f.endswith('.txt')]
    logger.info(f"Found {len(json_files)} JSON files in {prototype_dir}")
    for file in json_files:
        file_path = os.path.join(prototype_dir, file)
        data = read_cocos_file(file_path)  # Assuming this function only takes the file path
        laptop_check_consistency(data, file)  # Pass the file name directly here
    print("All files processed.")
    print("Results saved in ../../Data/Scene")

def save_scene_for_ontology(scene, name):
    """
    Appends scene data to the file for ontology.
    Creates the file if it doesn't exist.
    """
    with open("../../Data/Scene", "a") as f:  # Open in append mode
        if len(scene)> 0:
            f.write(f"{name}: {scene}\n")
        else:
            f.write(f"{name}: COCOS is not consistent - conflicts exist between rigid properties\n")


import os


def reset_scene_for_ontology():
    """
    Clears the contents of the scene file for ontology if it exists.
    Creates the file if it doesn't exist.
    """
    file_path = "../../Data/Scene"

    # Check if the file exists before opening
    if os.path.exists(file_path):
        with open(file_path, "w") as f:  # Open in write mode to clear the file
            f.write("")  # Clears the content of the file
    else:
        # Create the file if it doesn't exist
        with open(file_path, "w") as f:
            pass  # Just creates an empty file


def main():
    """Entry point."""
    reset_scene_for_ontology()
    read_all_json_files("../../Data/COCOS")

if __name__ == '__main__':
    main()