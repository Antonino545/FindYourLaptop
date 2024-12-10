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
    index=0
    for concept in ['head_concept', 'modifier_concept']:
        typical_props = combined[concept]['typical_properties']
        for col, attrs in typical_props.items():
            for attr in attrs:
                prefix = '-' if attr['attribute'].startswith('-') else '+'
                typical_attributes.append((index,f"{col}:{attr['attribute'].lstrip('-')}", 1 - attr['prob'] if prefix == '-' else attr['prob'], concept == 'head_concept', prefix))
                index += 1
        rigid_props = combined[concept]['rigid_properties']
        for col, attrs in rigid_props.items():
            for attr in attrs:
                prefix = '-' if attr.startswith('-') else '+'
                rigid_attributes.append((index,f"{col}:{attr.lstrip('-')}", concept == 'head_concept', prefix))
                index += 1
    return typical_attributes, rigid_attributes


def check_conflicts(typical_attributes, rigid_attributes):
    conflicts = {}

    # Check conflicts between rigid and typical attributes
    for r in rigid_attributes:
        for t in typical_attributes:
            # Compare the attribute names (before ':') and values (after ':')
            if r[1].split(':')[0] == t[1].split(':')[0] and r[1].split(':')[1] != t[1].split(':')[1]:
                attribute_name = r[1].split(':')[0]  # Extract the attribute name (before ':')
                rigid_pair = (r[0], 'R',r[1].split(':')[1],r[2],r[3])
                if attribute_name not in conflicts:
                    conflicts[attribute_name] = {}  # Initialize empty dictionary for each attribute name
                if rigid_pair not in conflicts[attribute_name]:
                    conflicts[attribute_name][rigid_pair] = []  # Initialize list for the rigid pair
                conflicts[attribute_name][rigid_pair].append((t[0],'T',t[1].split(':')[1],t[3],t[4]))

    # Check conflicts within rigid attributes (for duplicates)
    for r1 in rigid_attributes:
        for r2 in rigid_attributes:
            if r1 != r2 and r1[1].split(':')[0] == r2[1].split(':')[0] and r1[1].split(':')[1] != r2[1].split(':')[1]:
                attribute_name = r1[1].split(':')[0]
                rigid_pair1 = (r1[0], 'R',r1[1].split(':')[1],r1[2],r1[3])
                rigid_pair2 = (r2[0],'R',r2[1].split(':')[1],r2[2],r2[3])
                if attribute_name not in conflicts:
                    conflicts[attribute_name] = {}

                if rigid_pair1 not in conflicts[attribute_name]:
                    if rigid_pair2 not in conflicts[attribute_name]:
                        conflicts[attribute_name][rigid_pair1] = []

                if not conflicts[attribute_name].__contains__(rigid_pair2):
                    conflicts[attribute_name][rigid_pair1].append(rigid_pair2)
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
    print("Typical Attributes:", typical_attributes)
    print("Rigid Attributes:", rigid_attributes)
    conflitti = check_conflicts(typical_attributes, rigid_attributes)
    print("Conflicts:", conflitti)
    stop=0
    # se ci sono due proprietà rigide in conflitto tra loro aggiunge a stop 1
    for col in conflitti:
        print("Controllo conflitti per la colonna",col)
        for r in conflitti[col]:
            print("Rigida",r)

            for t in conflitti[col][r]:

                if t[1] == 'T':
                    print(" Tipica",t)
                elif t[1] == 'R':
                    print(" Rigida",t)
                    stop+=1

    print("Stop =",stop)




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
