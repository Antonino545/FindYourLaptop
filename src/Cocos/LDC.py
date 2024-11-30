import logging
import os
from typing import List, Tuple, Any

from owlready2 import Ontology

from src.Cocos.CocosReader import read_cocos_file
from src.OntologyTest.Ontology import ManageOntology

logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)


def LCD(Combined) :
    # Retrieve the typical properties
    typical_attributes =[]
    rigid_attributes = []
    head_TypicalProp = Combined.get('head_concept').get('typical_properties')
    for Col in head_TypicalProp:
         for atri in  head_TypicalProp[Col]:
             if atri['attribute'].startswith('-'):
                typical_attributes.append((f'{Col}:{atri['attribute'][1:]}', 1-atri['prob'], True,'-'))
             else:
                typical_attributes.append((f'{Col}:{atri['attribute']}', atri['prob'], True,'+'))
    modifier_TypicalProp = Combined.get('modifier_concept').get('typical_properties')
    for Col in modifier_TypicalProp:
        for atri in modifier_TypicalProp[Col]:
            if atri['attribute'].startswith('-'):
                typical_attributes.append((f'{Col}:{atri['attribute'][1:]}', 1-atri['prob'], False,'-'))
            else:
                typical_attributes.append((f'{Col}:{atri['attribute']}', atri['prob'], False,'+'))
    head_rigidProp = Combined.get('head_concept').get('rigid_properties')
    for Col in head_rigidProp:
        for atri in head_rigidProp[Col]:
            if atri.startswith('-'):
                rigid_attributes.append((f'{Col}:{atri[1:]}', True,'-'))
            else:
                rigid_attributes.append((f'{Col}:{atri}', True,'+'))
    modifier_rigidProp = Combined.get('modifier_concept').get('rigid_properties')
    for Col in modifier_rigidProp:
        for atri in modifier_rigidProp[Col]:
            if atri.startswith('-'):
                rigid_attributes.append((f'{Col}:{atri[1:]}', False,'-'))
            else:
                rigid_attributes.append((f'{Col}:{atri}', False,'+'))
    return typical_attributes,rigid_attributes

def checkConflic(typical_attributes, rigid_attributes):
    # Check for conflicts between typical and rigid attributes
    for t in typical_attributes:
        for r in rigid_attributes:
            if t[0].split(':')[1] == r[0].split(':')[1]:
                if t[3] == r[3]:
                    return True
    for r1 in rigid_attributes:
        for r2 in rigid_attributes:
            if r1[0].split(':')[1] == r2[0].split(':')[1]:
                if r1[2] == r2[2]:
                    return True
    return False

def ReadAllJsonFiles(prototype_dir: str) :
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.json')]
    logger.info(f"Found {len(json_files)} JSON files in {prototype_dir}")

    for i, file1 in enumerate(json_files, 1):
        LCD(read_cocos_file(file1))


if __name__ == '__main__':
    typical_attributes, rigid_attributes = LCD(read_cocos_file('Cocos_prototype/Apple_Chromebook.txt'))
    print(typical_attributes)
    print(rigid_attributes)
    print(checkConflic(typical_attributes, rigid_attributes))
