"""
Ontology Consistency Checker for Concept Properties.

This module provides functionality to analyze and check the consistency of
ontological attributes across different concepts, with a focus on typical
and rigid properties.

The main functions include extracting attributes from COCOS (Conceptual
Composition Space) files, checking for conflicts between attributes,
and verifying ontological consistency.
"""

import os
from typing import List, Dict, Tuple, Any

from src.Cocos.CocosReader import read_cocos_file
from src.Onto.ManageOntology import ManageOntology
from src.common import logger


def extract_attributes(combined: Dict[str, Any]) -> Tuple[List[Tuple], List[Tuple]]:
    """
    Extract typical and rigid attributes from combined data.

    Args:
        combined (dict): Dictionary containing combined data with typical
                         and rigid properties for head and modifier concepts.

    Returns:
        Tuple containing two lists:
        - typical_attributes: List of typical attribute tuples with structure
          (index, attribute_name, probability, is_head_concept, prefix)
        - rigid_attributes: List of rigid attribute tuples with structure
          (attribute_name, is_head_concept, prefix)
    """
    typical_attributes, rigid_attributes = [], []
    index = 0

    # Process typical properties
    for concept in ['head_concept', 'modifier_concept']:
        for col, attrs in combined[concept]['typical_properties'].items():
            for attr in attrs:
                # Determine prefix and probability
                prefix = '-' if attr['attribute'].startswith('-') else '+'
                prob = 1 - attr['prob'] if prefix == '-' else attr['prob']

                # Add typical attribute
                typical_attributes.append((
                    index,
                    f"{col}:{attr['attribute'].lstrip('-')}",
                    prob,
                    concept == 'head_concept',
                    prefix
                ))
                index += 1

        # Process rigid properties
        for col, attrs in combined[concept]['rigid_properties'].items():
            for attr in attrs:
                prefix = '-' if attr.startswith('-') else '+'

                # Add rigid attribute
                rigid_attributes.append((
                    f"{col}:{attr.lstrip('-')}",
                    concept == 'head_concept',
                    prefix
                ))

    return typical_attributes, rigid_attributes


def check_conflicts(
        typical_attributes: List[Tuple],
        rigid_attributes: List[Tuple]
) -> Dict[str, Dict[Tuple, List[Tuple]]]:
    """
    Identify conflicts between typical and rigid attributes.

    Args:
        typical_attributes (list): List of typical attribute tuples.
        rigid_attributes (list): List of rigid attribute tuples.

    Returns:
        Dict of conflicts, organized by attribute name, with conflicting
        attribute pairs.
    """
    conflicts = {}

    # Check conflicts within rigid attributes
    for r1 in rigid_attributes:
        for r2 in rigid_attributes:
            if (r1[0].split(':')[0] == r2[0].split(':')[0] and
                    r1[0].split(':')[1] != r2[0].split(':')[1] and
                    r1[0] != r2[0]):
                attribute_name = r1[0].split(':')[0]
                rigid_pair1 = ('R', r1[0].split(':')[1], r1[2])
                rigid_pair2 = ('R', r2[0].split(':')[1], r2[2])

                conflicts.setdefault(attribute_name, {}).setdefault(
                    rigid_pair1, []
                ).append(rigid_pair2)

    # Check conflicts between rigid and typical attributes
    for typical1 in typical_attributes:
        for rigid1 in rigid_attributes:
            if (typical1[1].split(':')[0] == rigid1[0].split(':')[0] and
                    typical1[1].split(':')[1] != rigid1[0].split(':')[1] and
                    typical1[3] != rigid1[1]):
                attribute_name = typical1[1].split(':')[0]
                rigid_pair = ('R', rigid1[0].split(':')[1], rigid1[1], rigid1[2])
                typical_pair = ('T', typical1[0], typical1[1].split(':')[1], typical1[2], typical1[3]
                                )

                conflicts.setdefault(attribute_name, {}).setdefault(rigid_pair, []).append(typical_pair)

    return conflicts


def check_consistency(
        typical: List[Tuple],
        rigid: List[Tuple],
        scene: List[str]
) -> bool:
    """
    Check the consistency of the ontology.

    Args:
        typical (list): List of typical attributes.
        rigid (list): List of rigid attributes.
        scene (list): List representing the scene.

    Returns:
        bool: True if the ontology is consistent, False otherwise.
    """
    ontology_manager = ManageOntology(typical, rigid, scene)
    consistency = ontology_manager.is_consistent()
    ontology_manager.save("Prova.owl")
    return consistency


def convert_to_ontology(typical_attributes: List[Tuple],
                        rigid_attributes: List[Tuple]
                        ) -> Tuple[List[Tuple], List[Tuple]]:
    """
    Convert attributes to ontology-compatible format.

    Args:
        typical_attributes (list): List of typical attributes.
        rigid_attributes (list): List of rigid attributes.

    Returns:
        Tuple of converted typical and rigid attributes.
    """
    # Convert typical attributes
    typical_ontology = []
    for attr in typical_attributes:
        if attr[3] == '+':
            typical_ontology.append((attr[1], attr[2], attr[3]))
        else:
            col, name = attr[1].split(':')
            typical_ontology.append((f'{col}:-{name}', attr[2], attr[3]))

    # Convert rigid attributes
    rigid_ontology = []
    for attr in rigid_attributes:
        if attr[2] == '+':
            rigid_ontology.append((attr[0], attr[1]))
        else:
            col, name = attr[0].split(':')
            rigid_ontology.append((f'{col}:-{name}', attr[1]))

    return typical_ontology, rigid_ontology


def laptop_check_consistency(cocs: Dict[str, Any]) -> None:
    """
    Perform consistency check on laptop concept attributes.

    Args:
        cocs (dict): Concept composition space data.
    """
    # Extract attributes
    typical_attributes, rigid_attributes = extract_attributes(cocs)

    # Check conflicts
    conflicts = check_conflicts(typical_attributes, rigid_attributes)
    print("Conflicts:", conflicts)

    # Track attributes that need to be set to zero
    zero_attributes = []
    stop_processing = False

    # Analyze conflicts
    for col in conflicts:
        print(f"Checking conflicts for column: {col}")

        for p1 in conflicts[col]:
            if p1[0] == 'R':
                if stop_processing:
                    break

                for p2 in conflicts[col][p1]:
                    match p2[0]:
                        case 'R':
                            print(f"    Conflict between rigid properties: {p1}, {p2}")
                            stop_processing = True
                            break
                        case 'T':
                            print(f"    Conflict between rigid and typical properties: {p1}, {p2}")
                            zero_attributes.append(p2[1])
            else:
                print("The propertu is typical")
    # Process if no rigid property conflicts
    if not stop_processing:
        print("No conflicts between rigid properties")
        # Convert attributes
        typical_ontology, rigid_ontology = convert_to_ontology(
            typical_attributes,
            rigid_attributes
        )

        # Print attributes to set to zero
        print("Attributes to set to zero due to conflicts:", zero_attributes)
        scene=[]
        for t1 in typical_attributes:# mette a 0 gli attributi che sono in zero_attributes
            if t1[0] in zero_attributes:

                scene.append('0')
            else:
                scene.append('1')
        print("Typical Properties:\n",typical_ontology)
        print("Rigid Properties:\n",rigid_ontology)
        print("Scene for Typical Properties:\n",scene)
        # Check overall consistency

        print(check_consistency(
            typical_ontology,
            rigid_ontology,
            scene
        ))
    else:
        print("Conflicts exist between rigid properties")
        print("COCOS is not consistent")


def read_all_json_files(prototype_dir: str) -> None:
    """
    Read and process all JSON files in the specified directory.

    Args:
        prototype_dir (str): Path to the directory containing JSON files.
    """
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    # Find all JSON files
    json_files = [
        os.path.join(prototype_dir, file)
        for file in os.listdir(prototype_dir)
        if file.endswith('.txt')
    ]

    logger.info(f"Found {len(json_files)} JSON files in {prototype_dir}")

    # Process each JSON file
    for file in json_files:
        laptop_check_consistency(read_cocos_file(file))


def main():
    """
    Main entry point for the ontology consistency checker.
    """
    # Example usage with a specific COCOS file
    laptop_check_consistency(read_cocos_file("../../Data/COCOS/Apple_Gaming.txt"))


if __name__ == '__main__':
    main()
