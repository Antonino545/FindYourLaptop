"""
Analyzes and verifies consistency of ontological attributes in cocos files.
Handles typical (probabilistic) and rigid (definite) properties.
"""
import asyncio
import os
import shutil
from typing import List, Dict, Tuple, Any

from src.cocos.CocosGenerator import process_prototypes
from src.cocos.CocosReader import read_cocos_file
from src.common import logger
from src.onto.ManageOntology import ManageOntology


def extract_attributes(cocos):
    """
    Extracts typical and rigid attributes from concept data.

    Returns:
         tuple:
            - typical_attributes: list of tuples with elements
              Property(index, col:attribute, probability, is_head, -/+)
            - rigid_attributes: list of tuples with elements
              Property(col:attribute, is_head, -/+)
    """
    typical_attributes, rigid_attributes = [], []

    for concept in ['head_concept', 'modifier_concept']:
        # Process typical properties
        for col, attrs in cocos[concept]['typical_properties'].items():
            for attr in attrs:
                prefix = '-' if attr['attribute'].startswith('-') else '+'

                prob = 1 - attr['prob'] if prefix == '-' else attr['prob']

                typical_attributes.append((

                    attr['index'],
                    f"{col}:{attr['attribute'].lstrip('-')}",
                    prob,
                    concept == 'head_concept',
                    prefix
                ))

        # Process rigid properties
        for col, attrs in cocos[concept]['rigid_properties'].items():
            for attr in attrs:
                prefix = '-' if attr.startswith('-') else '+'
                rigid_attributes.append((
                    f"{col}:{attr.lstrip('-')}",
                    concept == 'head_concept',
                    prefix
                ))

    return typical_attributes, rigid_attributes


def check_conflicts(typical_attributes, rigid_attributes):
    """
    Identifies conflicts between typical and rigid attributes.

    Conflict types:
    1. Rigid-Rigid conflicts: Conflicting rigid attributes within the same column
    2. Rigid-Typical conflicts: Conflicts between rigid and typical attributes

    Parameters
    ----------
    typical_attributes : list of tuples
        Tuples format: (index, "column:object", probability, is_head, property_sign)
        - index: Unique numerical identifier
        - "column:object": Column and object name
        - probability: Attribute probability
        - is_head: Primary attribute flag
        - property_sign: Attribute polarity ('+' or '-')

    rigid_attributes : list of tuples
        Tuples format: ("column:attribute", is_head, property_sign)
        - "column:attribute": Column and attribute name
        - is_head: Primary attribute flag
        - property_sign: Attribute polarity ('+' or '-')

    Returns
    -------
    dict
        Conflicts per column, with conflict types:
        - Rigid-Rigid: ('R', attribute_name, property_sign, conflicting_attribute)
        - Rigid-Typical: ('T', index, object_name, probability, is_head, property_sign, rigid_attribute)
    """
    conflicts = {}

    # Preprocess attributes for faster lookups
    rigid_by_column = {}
    for r in rigid_attributes:
        col, name = r[0].split(':')
        rigid_by_column.setdefault(col, []).append((name, r[1], r[2]))

    # Check rigid-rigid conflicts
    for col, rigid_list in rigid_by_column.items():
        for i, (name1, is_head1, sign1) in enumerate(rigid_list):
            for name2, is_head2, sign2 in rigid_list[i + 1:]:
                # Exclude negative-negative combination
                if not (sign1 == '-' and sign2 == '-'):
                    conflict = ('R', name1, name2)
                    conflicts.setdefault(col, set()).add(conflict)

                # Opposite sign conflict
                if sign1 == '+' and sign2 == '-':
                    conflict = ('R', name1, name2)
                    conflicts.setdefault(col, set()).add(conflict)

    # Check rigid-typical conflicts
    for r in rigid_attributes:
        col_ryg = r[0].split(':')[0]
        name_ryg = r[0].split(':')[1]

        for t in typical_attributes:
            col_typ, name_typ = t[1].split(':')
            # Negative rigid attribute conflicts with typical attribute
            if r[2] == '-' and col_ryg == col_typ and col_typ == 'RAM':
                if name_ryg == name_typ:
                    if r[2] =='-':
                        name_ryg= '-' + name_ryg
                    typical_conflict = ('T', t[0], name_typ, name_ryg)
                    conflicts.setdefault(col_typ, set()).add(typical_conflict)
            else:
                if r[2] == '-' and col_ryg == col_typ and name_ryg in name_typ:
                    if r[2] == '-':
                        name_ryg = '-' + name_ryg
                    typical_conflict = ('T', t[0], name_typ, name_ryg)
                    conflicts.setdefault(col_typ, set()).add(typical_conflict)
                # Positive rigid attribute with different typical attribute
                elif (r[2] == '+' and
                      col_typ == col_ryg and
                      name_typ != name_ryg and
                      t[3] != r[1]):
                    typical_conflict = ('T', t[0], name_typ, name_ryg)
                    conflicts.setdefault(col_typ, set()).add(typical_conflict)

    # Convert sets to lists for final output
    return {col: list(col_conflicts) for col, col_conflicts in conflicts.items()}


def convert_to_ontology(typical_attributes: List[Tuple], rigid_attributes: List[Tuple]) -> Tuple[
    List[Tuple], List[Tuple]]:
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


def laptop_check_consistency(cocs: Dict[str, Any], name: str) -> Tuple[bool, List[str]]:
    """
    Checks the consistency of laptop concept attributes.
    Prints results and handles conflicts.

    Parameters
    ----------
    cocs : dict
        Dictionary containing laptop concept data.
    name : str
        Name of the cocos file.

    Returns
    -------
    tuple
        A tuple containing:
        - consistency (bool): True if the scene is consistent, False otherwise.
        - scene (list): List of scene attributes.
    """

    typical_attributes, rigid_attributes = extract_attributes(cocs)
    conflicts = check_conflicts(typical_attributes, rigid_attributes)
    print(conflicts)
    zero_attributes = []

    for col in conflicts:
        print(f"Checking conflicts for column: {col}")
        for conflict in conflicts[col]:
            if conflict[0] == 'R':
                print(f"    Rigid conflict {col}:{conflict[1]} in conflict with {col}:{conflict[2]} ")
            else:
                print(f"    Typical property {col}:{conflict[2]} in conflict with rigid property {col}:{conflict[3]}")
                zero_attributes.append(conflict[1])
    typical_ontology, rigid_ontology = convert_to_ontology(typical_attributes, rigid_attributes)
    scene = ['0' if t1[0] in zero_attributes else '1' for t1 in typical_attributes]

    Onto = ManageOntology(typical_ontology, rigid_ontology, scene)
    consistenza = Onto.is_consistent()
    print("The cocos file is consistent" if consistenza else "The cocos file is not consistent")
    if consistenza:
        print("Scene:")
        print(f"    {scene}")
    else:
        scene = []

    print(f"The result will be saved in the bottom ../../data/cocos/{name}")

    return consistenza, scene


def process_all_cocos_files(cocos_path: str) -> None:
    """
    Processes all cocos files in the specified directory to check consistency and create a scene for each file.

    Parameters
    ----------
    cocos_path : str
        Path to the directory containing cocos files.

    Returns
    -------
    None
    """
    # Create the directory if it doesn't exist
    if not os.path.exists(cocos_path):
        os.makedirs(cocos_path)

    if not os.path.isdir(cocos_path):
        logger.error(f"Invalid directory: {cocos_path}")
        return

    cocos_files = [f for f in os.listdir(cocos_path) if f.endswith('.json')]
    logger.info(f"Found {len(cocos_files)} cocos files in {cocos_path}")

    # Iterate through JSON files with a progress bar
    for cocos in cocos_files:
        print("-" * 100)
        print(f"Processing cocos file: {cocos} ({cocos_files.index(cocos) + 1}/{len(cocos_files)})")

        file_path = os.path.join(cocos_path, cocos)
        coco_data = read_cocos_file(file_path)  # Assuming this function reads the file and returns data
        consistency, scene = laptop_check_consistency(coco_data, cocos)  # Pass file name directly here

        # Write results into the cocos file json
        coco_data['consistency'] = consistency
        coco_data['scene'] = scene
        with open(file_path, 'w', encoding='utf-8') as file:
            import json
            json.dump(coco_data, file, indent=4, ensure_ascii=False)

    print("-" * 100)
    print("All cocos files processed")
    print("Results saved in the bottom of each file cocos in ../../..data/cocos")


def checkJava():
    if shutil.which("java") is None:
        print("Java non è installato")
        return False
    return True


async def LaptopCheckConsistency():
    """
    Main function to check the consistency of the cocos files and create the scene
    """
    prototype_dir = '../../../data/prototypes/'
    await process_prototypes(prototype_dir)
    if not checkJava():
        print("Java is not installed, please install it to run the consistency check")
        return

    process_all_cocos_files('../../../data/cocos')


def test():#!!TODO sistemare consistency
    file_path = "../../../data/cocos/Everyday_Gaming.json"

    coco_data = read_cocos_file(file_path)  # Assuming this function reads the file and returns data
    consistency, scene = laptop_check_consistency(coco_data, "Everyday_Gaming.json")  # Pass file name directly here

    # Write results into the cocos file json
    coco_data['consistency'] = consistency
    coco_data['scene'] = scene
    with open(file_path, 'w', encoding='utf-8') as file:
        import json
        json.dump(coco_data, file, indent=4, ensure_ascii=False)


if __name__ == '__main__':
    asyncio.run(LaptopCheckConsistency())