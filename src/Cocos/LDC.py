import logging
import os

from src.Cocos.CocosReader import read_cocos_file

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
    Conflict = []
    seen = set()  # Set to track added conflicts and avoid duplicates
    for r in rigid_attributes:
        for t in typical_attributes:
            # Check if the attribute name matches and if values differ
            Col1= t[0].split(':')[0]
            Col2= r[0].split(':')[0]
            if Col1 == Col2 and t[0].split(':')[1] != r[0].split(':')[1] :
                # Create a sorted tuple of the attribute pair for uniqueness
                conflict_pair = ([(r[0], 'R', r[1]), (t[0], 'T', t[1])])
                Conflict.append(conflict_pair)

    # Check for conflicts within rigid attributes
    for r1 in rigid_attributes:
        for r2 in rigid_attributes:
            if r1 != r2:  # Ensure we don't compare the same entry with itself
                # Check if the attribute name matches and if values differ
                    Col1= r1[0].split(':')[0]
                    Col2= r2[0].split(':')[0]
                    if Col1 == Col2 and r1[0].split(':')[1] != r2[0].split(':')[1] :
                    # Create a sorted tuple of the attribute pair for uniqueness
                        conflict_pair = tuple(sorted([(r1[0], 'R', r1[1]), (r2[0], 'R', r2[1])]))

                    # Add to the result if not already seen
                        if conflict_pair not in seen:
                            Conflict.append(conflict_pair)
                            seen.add(conflict_pair)

    return Conflict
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
    print("Conflict between typical and rigid attributes:", checkConflic(typical_attributes, rigid_attributes))
