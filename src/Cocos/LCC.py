import logging
import os

from src.Cocos.CocosReader import read_cocos_file
from src.Ontology.CreateOntology import ManageOntology
from src.common import logger

def check_consistency(typical, rigid, scene):
    x = ManageOntology(typical, rigid, scene)
    consistency = x.is_consistent()
    x.save("Prova.owl")
    print(consistency)
    return consistency

def extract_attributes(combined):
    typical_attributes, rigid_attributes = [], []
    index = 0
    indexrigid=0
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
                rigid_attributes.append((f"{indexrigid}r", f"{col}:{attr.lstrip('-')}", concept == 'head_concept', prefix))
                indexrigid += 1
    return typical_attributes, rigid_attributes


def check_conflicts(typical_attributes, rigid_attributes):
    """
    Check for conflicts between typical and rigid attributes,
    and between typical attributes themselves.

    Args:
    - typical_attributes: List of typical attribute tuples
    - rigid_attributes: List of rigid attribute tuples

    Returns:
    - Dictionary of conflicts by attribute name
    """
    conflicts = {}

    # Check conflicts within rigid attributes (for duplicates)
    for i, r1 in enumerate(rigid_attributes):
        for r2 in rigid_attributes[i + 1:]:
            if (r1[1].split(':')[0] == r2[1].split(':')[0] and
                    r1[1].split(':')[1] != r2[1].split(':')[1] and
                    r1[2] != r2[2]):
                attribute_name = r1[1].split(':')[0]
                rigid_pair1 = (r1[0], 'R', r1[1].split(':')[1], r1[2], r1[3])
                rigid_pair2 = (r2[0], 'R', r2[1].split(':')[1], r2[2], r2[3])

                conflicts.setdefault(attribute_name, {}).setdefault(rigid_pair1, []).append(rigid_pair2)

    # Check conflicts between rigid and typical attributes
    for typical1 in typical_attributes:
        for rigid1 in rigid_attributes:
            if (typical1[1].split(':')[0] == rigid1[1].split(':')[0] and
                    typical1[1].split(':')[1] != rigid1[1].split(':')[1] and
                    typical1[3] != rigid1[2]):
                attribute_name = typical1[1].split(':')[0]
                rigid_pair = (rigid1[0], 'R', rigid1[1].split(':')[1], rigid1[2], rigid1[3])
                typical_pair = (typical1[0], 'T', typical1[1].split(':')[1], typical1[2], typical1[3])

                conflicts.setdefault(attribute_name, {}).setdefault(rigid_pair, []).append(typical_pair)

    """
    # Check conflicts between typical attributes
    for i, typical1 in enumerate(typical_attributes):
        for typical2 in typical_attributes[i + 1:]:
            if (typical1[1].split(':')[0] == typical2[1].split(':')[0] and
                    typical1[1].split(':')[1] != typical2[1].split(':')[1] and
                    typical1[3] != typical2[3]):
                attribute_name = typical1[1].split(':')[0]
                typical_pair1 = (typical1[0], 'T', typical1[1].split(':')[1], typical1[2], typical1[3])
                typical_pair2 = (typical2[0], 'T', typical2[1].split(':')[1], typical2[2], typical2[3])

                conflicts.setdefault(attribute_name, {}).setdefault(typical_pair1, []).append(typical_pair2)
    """
    return conflicts


def read_all_json_files(prototype_dir):
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.json')]
    logger.info(f"Found {len(json_files)} JSON files in {prototype_dir}")

    for file in json_files:
        extract_attributes(read_cocos_file(file))


def laptop_check_consisnty(cocs):
    typical_attributes, rigid_attributes = extract_attributes(cocs)
    print("-" * 50)

    print("Typical Attributes:")

    colonnaprecedente = ''
    for i in typical_attributes:
        if(i[1].split(':')[0]!=colonnaprecedente):
            colonnaprecedente = i[1].split(':')[0]
            print("Colonna:", colonnaprecedente)
        print(f"    {i[1].split(':')[1]}", i[2], i[3], i[4])
    print("-" * 50)
    print("Rigid Attributes:")
    colonnaprecedente = ''
    for i in rigid_attributes:
        if (i[1].split(':')[0] != colonnaprecedente):
            colonnaprecedente = i[1].split(':')[0]
            print("Colonna:", colonnaprecedente)
        print(f"    {i[1].split(':')[1]}", i[2], i[3])
    conflitti = check_conflicts(typical_attributes, rigid_attributes)
    print("Conflicts:", conflitti)
    stop=0

    # se ci sono due proprietà rigide in conflitto tra loro aggiunge a stop 1

    for col in conflitti:
        print("-" * 50)
        print("Controllo conflitti per la colonna:", col)

        stop = 0  # Variabile per tracciare se interrompere

        for r1 in conflitti[col]:
            if stop > 0:  # Verifica se interrompere il ciclo esterno
                break

            for c2 in conflitti[col][r1]:
                print(f"    Conflitto tra {r1[2]} e {c2[2]}")

                if c2[1] == 'R':
                    stop += 1


    print("-" * 50)
    print("Fine analisi conflitti")
    if stop == 0:
        print("Non ci sono conflitti tra proprietà rigide")
        # Convert attributes to ontology
        typical_attributes, rigid_attributes = convert_to_ontology(typical_attributes, rigid_attributes)
        # Initialize the scene with ones for each typical attribute
        check_consistency(typical_attributes, rigid_attributes, ['1'] * len(typical_attributes))

    else:
        print("Ci sono conflitti tra proprietà rigide")
        print("Cocos non consistente")




def convert_to_ontology(typical_attributes, rigid_attributes):
    typicalont = []
    rigidont = []
    for typical in typical_attributes:
        if typical[3] == '+':
            typicalont.append((typical[0], typical[1], typical[2], typical[3]))
        else:
            col, attr = typical[1].split(':')
            typicalont.append(( f'{col}:-{attr}', typical[2], typical[3]))
    for rigid in rigid_attributes:
        if rigid[2] == '+':
            rigidont.append(( rigid[1],rigid[2]))
        else:
            col, attr = rigid[1].split(':')
            rigidont.append(( f'{col}:-{attr}', rigid[2]))
    return typicalont, rigidont


if __name__ == '__main__':
    laptop_check_consisnty((read_cocos_file("../../Data/COCOS/Apple_Gaming.txt")))
