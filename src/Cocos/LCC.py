import os

from src.Cocos.CocosReader import read_cocos_file
from src.Onto.ManageOntology import ManageOntology
from src.common import logger

def check_consistency(typical, rigid, scene):
    """
    Check the consistency of the ontology.

    Args:
    - typical (list): List of typical attributes.
    - rigid (list): List of rigid attributes.
    - scene (list): List representing the scene.

    Returns:
    - bool: True if the ontology is consistent, False otherwise.
    """
    x = ManageOntology(typical, rigid, scene)
    consistency = x.is_consistent()
    x.save("Prova.owl")
    return consistency

def extract_attributes(combined):
    """
    Extract typical and rigid attributes from the combined data.

    Args:
    - combined (dict): Dictionary containing combined data with typical and rigid properties.

    Returns:
    - tuple: A tuple containing two lists:
        1. List of typical attributes.
        2. List of rigid attributes.
    """
    typical_attributes, rigid_attributes = [], []
    index = 0
    for concept in ['head_concept', 'modifier_concept']:
        for col, attrs in combined[concept]['typical_properties'].items():
            for attr in attrs:
                prefix = '-' if attr['attribute'].startswith('-') else '+'
                prob = 1 - attr['prob'] if prefix == '-' else attr['prob']
                typical_attributes.append((index, f"{col}:{attr['attribute'].lstrip('-')}", prob, concept == 'head_concept', prefix))
                index += 1
        for col, attrs in combined[concept]['rigid_properties'].items():
            for attr in attrs:
                prefix = '-' if attr.startswith('-') else '+'
                rigid_attributes.append((f"{col}:{attr.lstrip('-')}", concept == 'head_concept', prefix))
    return typical_attributes, rigid_attributes

def check_conflicts(typical_attributes, rigid_attributes):
    """
    Check for conflicts between typical and rigid attributes,
    and between typical attributes themselves.

    Args:
    - typical_attributes (list): List of typical attribute tuples.
    - rigid_attributes (list): List of rigid attribute tuples.

    Returns:
    - dict: Dictionary of conflicts by attribute name.
    """
    conflicts = {}

    # Check conflicts within rigid attributes (for duplicates)
    for r1 in rigid_attributes:
        for r2 in rigid_attributes:
            if (r1[0].split(':')[0] == r2[0].split(':')[0] and
                    r1[0].split(':')[1] != r2[0].split(':')[1] and
                    r1[0] != r2[0]):
                attribute_name = r1[1].split(':')[0]
                rigid_pair1 = ( 'R', r1[0].split(':')[1], r1[2])
                rigid_pair2 = ( 'R', r2[0].split(':')[1], r2[2])

                conflicts.setdefault(attribute_name, {}).setdefault(rigid_pair1, []).append(rigid_pair2)

    # Check conflicts between rigid and typical attributes
    for typical1 in typical_attributes:
        for rigid1 in rigid_attributes:
            if (typical1[1].split(':')[0] == rigid1[0].split(':')[0] and
                    typical1[1].split(':')[1] != rigid1[0].split(':')[1] and
                    typical1[3] != rigid1[1]):
                attribute_name = typical1[1].split(':')[0]
                rigid_pair = ('R', rigid1[0].split(':')[1], rigid1[1], rigid1[2])
                typical_pair = ('T',typical1[0], typical1[1].split(':')[1], typical1[2], typical1[3])

                conflicts.setdefault(attribute_name, {}).setdefault(rigid_pair, []).append(typical_pair)

    return conflicts

def read_all_json_files(prototype_dir):
    """
    Read all JSON files from the specified directory.

    Args:
    - prototype_dir (str): Path to the directory containing JSON files.

    Returns:
    - None
    """
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.json')]
    logger.info(f"Found {len(json_files)} JSON files in {prototype_dir}")

    for file in json_files:
        extract_attributes(read_cocos_file(file))

def laptop_check_consisnty(cocs):
    typical_attributes, rigid_attributes = extract_attributes(cocs)
    conflitti = check_conflicts(typical_attributes, rigid_attributes)
    print("Conflitti:", conflitti)
    stop = 0
    semprezero=[]
    # se ci sono due proprietà rigide in conflitto tra loro aggiunge a stop 1
    for col in conflitti:
        print("Controllo conflitti per la colonna:", col)
        stop = 0  # Variabile per tracciare se interrompere

        for r1 in conflitti[col]:
            if stop > 0:  # Verifica se interrompere il ciclo esterno
                break

            for c2 in conflitti[col][r1]:

                if c2[0] == 'R':
                    print("Conflitto tra proprietà rigide:", r1, c2)
                    stop += 1
                if c2[0] == 'T':
                    print("Conflitto tra proprietà rigide e tipiche:", r1, c2)
                    semprezero.append(c2[1])


    if stop == 0:
        print("Non ci sono conflitti tra proprietà rigide")
        # Convert attributes to ontology
        typical_attributes, rigid_attributes = convert_to_ontology(typical_attributes, rigid_attributes)
        # Initialize the scene with ones for each typical attribute
        print("Proprieta che devono messere a 0 perche in conflitto con proprietà rigide", semprezero)
        check_consistency(typical_attributes, rigid_attributes, ['1'] * len(typical_attributes))

    else:
        print("Ci sono conflitti tra proprietà rigide")
        print("Cocos non consistente")

def convert_to_ontology(typical_attributes, rigid_attributes):

    # Convert typical attributes
    typicalont = []
    for attr in typical_attributes:
        if attr[3] == '+':
            typicalont.append((attr[1], attr[2], attr[3]))
        else:
            col, name = attr[1].split(':')
            typicalont.append((f'{col}:-{name}', attr[2], attr[3]))
    print(typicalont)
    # Convert rigid attributes
    rigidont = []
    for attr in rigid_attributes:
        if attr[2] == '+':
            rigidont.append((attr[0], attr[1]))
        else:
            col, name = attr[0].split(':')
            rigidont.append((f'{col}:-{name}', attr[1]))
    print(rigidont)
    return typicalont, rigidont

if __name__ == '__main__':
    laptop_check_consisnty((read_cocos_file("../../Data/COCOS/Apple_Gaming.txt")))