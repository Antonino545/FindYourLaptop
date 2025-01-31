"""
Analyzes and verifies consistency of ontological attributes in COCOS files.
Handles typical (probabilistic) and rigid (definite) properties.
"""

import os
from typing import List, Dict, Tuple, Any

from tqdm import tqdm  # Import tqdm for the progress bar

from LaptopClassifier.src.Cocos.CocosGenerator import process_prototypes
from LaptopClassifier.src.Cocos.CocosReader import read_cocos_file
from LaptopClassifier.src.Onto.ManageOntology import ManageOntology
from LaptopClassifier.src.common import logger


def extract_attributes(combined: Dict[str, Any]) -> Tuple[List[Tuple], List[Tuple]]:
    """
    Extracts typical and rigid attributes from concept data.
    Returns (typical_attributes, rigid_attributes) tuple.
    """
    typical_attributes, rigid_attributes = [], []

    for concept in ['head_concept', 'modifier_concept']:
        # Process typical properties
        for col, attrs in combined[concept]['typical_properties'].items():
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
        for col, attrs in combined[concept]['rigid_properties'].items():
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
    Identifica i conflitti tra attributi tipici e rigidi.
    Restituisce un dizionario di conflitti per nome dell'attributo.
    """
    conflicts = {}

    # Controlla i conflitti rigido-rigido
    for r1 in rigid_attributes:
        colr1, namer1 = r1[0].split(':')
        for r2 in rigid_attributes:
            colr2, namer2 = r2[0].split(':')
            if colr2 == colr1 and namer2 != namer1:
                if not (r1[2] == '-' and r2[2] == '-'):
                    attr_name = colr1
                    pair2 = ('R', namer2, r2[2], f"{namer1}")
                    if attr_name not in conflicts:
                        conflicts[attr_name] = set()
                    conflicts[attr_name].add(pair2)
            elif r1[2] == '+' and r2[2] == '-' and colr2 == colr1:
                attr_name = colr1
                rigid1 = ('R', namer1, r1[2], f"{namer2}")
                if attr_name not in conflicts:
                    conflicts[attr_name] = set()
                conflicts[attr_name].add(rigid1)

    # Controlla i conflitti rigido-tipico
    for r1 in rigid_attributes:
        colryg, nameryg = r1[0].split(':')
        for t1 in typical_attributes:
            typical_pair = ('T', t1[0], t1[1].split(':')[1], t1[2], t1[3], f"{nameryg}")
            coltyp, nametyp = t1[1].split(':')
            if r1[2] == '-' and colryg == coltyp:
                if nameryg in nametyp:
                    if coltyp not in conflicts:
                        conflicts[coltyp] = set()
                    conflicts[coltyp].add(typical_pair)
            elif (r1[2] == '+' and
                  (coltyp.replace('_', '') == colryg.replace('_', '') or colryg.replace('_', '') in coltyp.replace('_',
                                                                                                                   '')) and
                  nametyp != nameryg and t1[3] != r1[1]):
                if coltyp not in conflicts:
                    conflicts[coltyp] = set()
                conflicts[coltyp].add(typical_pair)

    # Converti i set in liste
    for key in conflicts:
        conflicts[key] = list(conflicts[key])

    return conflicts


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


def laptop_check_consistency(cocs: Dict[str, Any], name):
    """
    Checks consistency of laptop concept attributes.
    Prints results and handles conflicts.
    """

    typical_attributes, rigid_attributes = extract_attributes(cocs)
    conflicts = check_conflicts(typical_attributes, rigid_attributes)
    zero_attributes = []
    print("-" * 100)
    print(f"Result of COCOS {name.replace(".txt", "")}")
    for col in conflicts:
        print(f"Checking conflicts for column: {col}")
        for conflict in conflicts[col]:
            if conflict[0] == 'R':
                print(f"    Rigid conflict {col}:{conflict[1]} in conflict with {col}:{conflict[3]} ")
            else:
                print(f"    Typical property {col}:{conflict[2]} in conflict with rigid property {col}:{conflict[5]}")
                zero_attributes.append(conflict[1])
    typical_ontology, rigid_ontology = convert_to_ontology(typical_attributes, rigid_attributes)
    scene = ['0' if t1[0] in zero_attributes else '1' for t1 in typical_attributes]

    Onto = ManageOntology(typical_ontology, rigid_ontology, scene)
    consistenza = Onto.is_consistent()
    print("Consistency check result:", consistenza)
    """
    print("Typical Properties:")
    print(f"    {typical_attributes}")
    print("Rigid Properties:")
    print(f"    {rigid_ontology}")
    print("Set to zero:")
    print(f"    {zero_attributes}")
 
    """
    if consistenza:
        print("Scene:")
        print(f"    {scene}")
        print("The scene is consistent")
    else:
        scene = []
        print("Scene:")
        print(f"    {scene}")
        print("The scene is not consistent")
    print(f"The result will be saved in the bottom ../../Data/COCOS/{name}")

    return consistenza, scene


def read_all_json_files(prototype_dir: str) -> None:
    """
    Processes all JSON files in a directory.
    """
    # Crea la cartella se non esiste
    if not os.path.exists(prototype_dir):
        os.makedirs(prototype_dir)

    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return
    txt_file = [f for f in os.listdir(prototype_dir) if f.endswith('.txt')]
    logger.info(f"Found {len(txt_file)} TXT files in {prototype_dir}")

    # Iterate through JSON files with a progress bar
    for file in tqdm(txt_file, desc="Processing TXT files", unit="file"):
        file_path = os.path.join(prototype_dir, file)
        data = read_cocos_file(file_path)  # Assuming this function reads the file and returns data
        consistency, scene = laptop_check_consistency(data, file)  # Pass file name directly here

        # Write results to the corresponding file
        with open(f"{prototype_dir}/{file}", "a") as f:
            f.write("-" * 100 + "\n")
            f.write(f"Result of COCOS {file.replace('.txt', '')} consistency check:\n")
            f.write("Consistency check result: " + str(consistency) + "\n")
            f.write("Scene: " + str(scene) + "\n")

    print("All files processed.")
    print("Results saved in ../../Data/COCOS/")


def LaptopCheckConsistency():
    """Entry point."""
    print("GENERATING COCOS PROTOTYPES")
    prototype_dir = '../../../Data/Prototypes/'
    process_prototypes(prototype_dir)

    print("If you want to check the consistency of the COCOS files, please wait a few minutes")
    print("if you don't have java installed, please install it")
    input("Press Enter to continue...")

    read_all_json_files('../../../Data/COCOS')


def test():
    file_path = "../../../Data/COCOS/Apple_Chromebook.txt"
    data = read_cocos_file(file_path)  # Assuming this function reads the file and returns data
    laptop_check_consistency(data, "Apple_Chromebook.txt")


if __name__ == '__main__':
    LaptopCheckConsistency()
