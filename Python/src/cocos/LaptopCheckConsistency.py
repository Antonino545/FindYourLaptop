"""
Analyzes and verifies consistency of ontological attributes in cocos files.
Handles typical (probabilistic) and rigid (definite) properties.
"""
import os
import shutil
import json
import concurrent.futures
from itertools import combinations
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
        for col, attrs in cocos[concept].get('typical_properties', {}).items():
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
        for col, attrs in cocos[concept].get('rigid_properties', {}).items():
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
    Optimized to use itertools.combinations and set memberships.
    """
    conflicts = {}

    # Preprocess attributes for faster lookups
    rigid_by_column = {}
    for r in rigid_attributes:
        col, name = r[0].split(':', 1)
        rigid_by_column.setdefault(col, []).append((name, r[1], r[2]))

    # Check rigid-rigid conflicts
    for col, rigid_list in rigid_by_column.items():
        for (name1, is_head1, sign1), (name2, is_head2, sign2) in combinations(rigid_list, 2):
            # Exclude negative-negative combination
            if not (sign1 == '-' and sign2 == '-'):
                conflict = ('R', name1, name2)
                conflicts.setdefault(col, set()).add(conflict)

            # Opposite sign conflict
            if sign1 == '+' and sign2 == '-':
                conflict = ('R', name1, name2)
                conflicts.setdefault(col, set()).add(conflict)

    # Check rigid-typical conflicts using fast lookups
    for r in rigid_attributes:
        col_ryg, name_ryg = r[0].split(':', 1)
        for t in typical_attributes:
            col_typ, name_typ = t[1].split(':', 1)
            if col_ryg != col_typ:
                continue
                
            # Negative rigid attribute conflicts with typical attribute
            if r[2] == '-' and col_typ == 'RAM':
                if name_ryg == name_typ:
                    ryg_val = '-' + name_ryg if r[2] == '-' else name_ryg
                    conflicts.setdefault(col_typ, set()).add(('T', t[0], name_typ, ryg_val))
            else:
                if r[2] == '-' and name_ryg in name_typ:
                    ryg_val = '-' + name_ryg if r[2] == '-' else name_ryg
                    conflicts.setdefault(col_typ, set()).add(('T', t[0], name_typ, ryg_val))
                # Positive rigid attribute with different typical attribute
                elif r[2] == '+' and name_typ != name_ryg and t[3] != r[1]:
                    conflicts.setdefault(col_typ, set()).add(('T', t[0], name_typ, name_ryg))

    # Convert sets to lists for final output
    return {col: list(col_conflicts) for col, col_conflicts in conflicts.items()}


def convert_to_ontology(typical_attributes: List[Tuple], rigid_attributes: List[Tuple]) -> Tuple[List[Tuple], List[Tuple]]:
    """
    Converts attributes to ontology format.
    Returns (typical_ontology, rigid_ontology) tuple.
    """
    typical_ontology = []
    rigid_ontology = []
    for attr in typical_attributes:
        col, name = attr[1].split(':', 1)
        if attr[4] == '+':
            typical_ontology.append((f'{col}:{name}', attr[2], attr[3]))
        else:
            typical_ontology.append((f'{col}:-{name}', attr[2], attr[3]))

    for attr in rigid_attributes:
        if attr[2] == '+':
            rigid_ontology.append((attr[0], attr[1]))
        else:
            col, name = attr[0].split(':', 1)
            rigid_ontology.append((f'{col}:-{name}', attr[1]))

    return typical_ontology, rigid_ontology


def laptop_check_consistency(cocs: Dict[str, Any], name: str) -> Tuple[bool, List[str]]:
    """
    Checks the consistency of laptop concept attributes.
    Prints results and handles conflicts.
    """
    typical_attributes, rigid_attributes = extract_attributes(cocs)
    conflicts = check_conflicts(typical_attributes, rigid_attributes)
    
    zero_attributes = []
    for col in conflicts:
        for conflict in conflicts[col]:
            if conflict[0] == 'R':
                # Rigid conflict
                pass
            else:
                # Typical property conflict
                zero_attributes.append(conflict[1])
                
    typical_ontology, rigid_ontology = convert_to_ontology(typical_attributes, rigid_attributes)
    scene = ['0' if t1[0] in zero_attributes else '1' for t1 in typical_attributes]

    Onto = ManageOntology(typical_ontology, rigid_ontology, scene)
    consistenza = Onto.is_consistent()

    return consistenza, scene


def process_single_cocos_file(args):
    """
    Helper function to process a single cocos file for parallel execution.
    """
    file_path, cocos = args
    try:
        coco_data = read_cocos_file(file_path)
        consistency, scene = laptop_check_consistency(coco_data, cocos)

        # Write results into the cocos file json
        coco_data['consistency'] = consistency
        coco_data['scene'] = scene
        with open(file_path, 'w', encoding='utf-8') as file:
            json.dump(coco_data, file, indent=4, ensure_ascii=False)
        return True, cocos
    except Exception as e:
        logger.error(f"Error processing {cocos}: {e}")
        return False, cocos


def process_all_cocos_files(cocos_path: str) -> List[str]:
    """
    Processes all cocos files in the specified directory to check consistency in parallel.
    Returns the names of the files that could not be processed.
    """
    if not os.path.exists(cocos_path):
        os.makedirs(cocos_path)

    if not os.path.isdir(cocos_path):
        logger.error(f"Invalid directory: {cocos_path}")
        return [cocos_path]

    cocos_files = [f for f in os.listdir(cocos_path) if f.endswith('.json')]
    logger.info(f"Found {len(cocos_files)} cocos files in {cocos_path}")
    
    args_list = [(os.path.join(cocos_path, cocos), cocos) for cocos in cocos_files]
    
    print("-" * 100)
    print(f"Starting parallel consistency check for {len(cocos_files)} files...")
    
    failed = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=os.cpu_count()) as executor:
        for i, (success, cocos) in enumerate(executor.map(process_single_cocos_file, args_list), 1):
            if success:
                print(f"[{i}/{len(cocos_files)}] Processed {cocos} successfully")
            else:
                failed.append(cocos)
                print(f"[{i}/{len(cocos_files)}] Failed to process {cocos}")
                
    print("-" * 100)
    print(f"All cocos files processed. {len(cocos_files) - len(failed)}/{len(cocos_files)} succeeded.")
    print(f"Results saved in the bottom of each cocos file in {cocos_path}")
    return failed


def checkJava():
    if shutil.which("java") is None:
        print("Java is not installed")
        return False
    return True


def LaptopCheckConsistency():
    """
    Main function to check the consistency of the cocos files and create the scene
    """
    prototype_dir = '../../../data/prototypes/'
    
    # Process prototypes (this creates the combined JSONs)
    process_prototypes(prototype_dir)
    
    if not checkJava():
        print("Java is not installed, please install it to run the consistency check")
        return

    process_all_cocos_files('../../../data/cocos')


if __name__ == '__main__':
    LaptopCheckConsistency()