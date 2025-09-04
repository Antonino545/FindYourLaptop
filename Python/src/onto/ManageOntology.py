import os
from random import randint

from owlready2 import onto_path, World, types, sync_reasoner_hermit, Thing, ObjectProperty, Not


class ManageOntology:
    def __init__(self, tipical_attrs, rigid_attrs, scene):
        self.rigid_attrs = rigid_attrs
        self.tipical_attrs = tipical_attrs
        self.scene = scene

        onto_path.append(os.path.dirname(os.path.abspath(__file__)))
        self.my_world = World()
        self.onto = self.my_world.get_ontology(f"http://www.example.org/onto.owl#{randint(0, 99)}")

        self.head = self.create_class('head')
        self.modifier = self.create_class('modifier')

        self.columns = [
            'DiskCapacity', 'CPU', 'GPU', 'OS',
            'ItemWeight', 'Resolution', 'RAM',
            'Length', 'Width', 'Height',
            'DedicatedGPU', 'ScreenSize', 'Touchscreen', 'Convertable'
        ]

        self.colum_class = [
            (column, self.create_class(column)) for column in self.columns
        ]

        # Create the base structure first
        self.add_attrs()

        # Then add typical attributes
        self.add_tipical_attrs()

        # Create combined class after all attributes are added
        self.combined = self.create_class('combined')
        self.combined.equivalent_to.append(self.head & self.modifier)

        # Add typical combined attributes last
        self.add_tipical_combined_attrs()

        # Create individual
        self.ind = self.combined("ind")

    def add_attrs(self):
        """Add rigid attributes with conflict handling"""
        for name, ishead in self.rigid_attrs:
            col, attrs = name.split(':')
            attr_name = attrs.lstrip('-')

            # Create the attribute class
            tmp_attr = self.create_class(f'{col}:{attr_name}',
                                         parent=self.colum_class[self.columns.index(col)][1])

            # Handle negation
            if attrs.startswith('-'):
                tmp_attr = Not(tmp_attr)

            # Add to appropriate class
            target_class = self.head if ishead else self.modifier
            target_class.is_a.append(tmp_attr)

            # Check for conflicts with other rigid attributes in the same column
            if ishead:
                for r in self.rigid_attrs:
                    r_col, r_attrs = r[0].split(':')
                    # Check if attributes are in same column and one is head while other is modifier
                    if col == r_col and attrs != r_attrs and not r[1]:
                        # Create the conflicting attribute
                        tmp_not_attr = self.create_class(
                            f'{col}:{r_attrs.lstrip('-')}',
                            parent=self.colum_class[self.columns.index(col)][1]
                        )
                        # Add negation of conflicting attribute
                        tmp_not_attr = Not(tmp_not_attr)
                        # Add to appropriate class based on head/modifier status
                        if r[1]:
                            self.head.is_a.append(tmp_not_attr)
                        else:
                            self.modifier.is_a.append(tmp_not_attr)

    def add_tipical_attrs(self):
        """Add typical attributes with improved conflict handling"""
        for i, (name, prob, ishead) in enumerate(self.tipical_attrs):
            if self.scene[i] != '1':  # Skip if not enabled in scene
                continue

            col, attrs = name.split(':')
            attr_name = attrs.lstrip('-')

            # Create attribute class
            tmp_attr = self.create_class(f'{col}:{attr_name.replace(' ', '_')}',
                                         parent=self.colum_class[self.columns.index(col)][1])

            if attrs.startswith('-'):
                tmp_attr = Not(tmp_attr)

            # Create supporting classes for probabilistic reasoning
            if ishead:
                self._add_head_typical_attr(tmp_attr)
            else:
                self._add_modifier_typical_attr(tmp_attr)

    def _add_head_typical_attr(self, tmp_attr):
        head1 = self.create_class('head1')
        heads = self.create_class('heads')
        not_head1 = self.create_class('not_head1')

        heads.equivalent_to.append(self.head & head1)
        not_head1.equivalent_to.append(Not(head1))
        head_r = self.create_property('head_R')

        heads.is_a.append(tmp_attr)
        head1.is_a.append(head_r.only(Not(self.head) & head1))
        not_head1.is_a.append(head_r.some(self.head & head1))

    def _add_modifier_typical_attr(self, tmp_attr):
        modifier1 = self.create_class('modifier1')
        modifiers = self.create_class('modifiers')
        not_modifier1 = self.create_class('not_modifier1')

        modifiers.equivalent_to.append(self.modifier & modifier1)
        not_modifier1.equivalent_to.append(Not(modifier1))
        modifier_r = self.create_property('modifier_R')

        modifiers.is_a.append(tmp_attr)
        modifier1.is_a.append(modifier_r.only(Not(self.modifier) & modifier1))
        not_modifier1.is_a.append(modifier_r.some(self.modifier & modifier1))

    def add_tipical_combined_attrs(self):
        """Add typical combined attributes with improved conflict handling"""
        for i, (name, prob, ishead) in enumerate(self.tipical_attrs):
            if self.scene[i] != '1':
                continue

            col, attrs = name.split(':')
            attr_name = attrs.lstrip('-')

            # Create the combined attribute
            tmp_attr = self.create_class(
                f"{col}{attr_name.replace(' ', '_')}_{i}",
                parent=self.colum_class[self.columns.index(col)][1]
            )

            # Create unique classes for each attribute to prevent collisions
            combined1 = self.create_class('combined1')
            combineds = self.create_class('combineds')
            not_combined1 = self.create_class('not_combined1')
            combined_r = self.create_property('combined_R')

            # Apply negation if needed
            if attrs.startswith('-'):
                tmp_attr = Not(tmp_attr)

            # Set up the probabilistic reasoning structure
            combineds.equivalent_to.append(self.combined & combined1)
            not_combined1.equivalent_to.append(Not(combined1))

            combineds.is_a.append(tmp_attr)
            combined1.is_a.append(combined_r.only(Not(self.combined) & combined1))
            not_combined1.is_a.append(combined_r.some(self.combined & combined1))

            if not attrs.startswith('-'):
                # Check for conflicts with rigid attributes
                for namerig, isheadrig in self.rigid_attrs:
                    colrig, attrsrig = namerig.split(':')
                    if attrsrig.startswith('-') and colrig == col:
                        attrsrig = attrsrig[1:]
                        if colrig == 'RAM' or colrig == 'ScreenSize':
                            if attrs == attrsrig:
                                print(
                                    f"Conflict detected with rigid attribute for column:{col} from rigid atribute {namerig} and typical attribute {name}")
                                not_tmp = Not(tmp_attr)
                                # Set up the probabilistic reasoning structure
                                combineds.is_a.append(not_tmp)

                                break
                        else:
                            if attrs.startswith(attrsrig):
                                print(
                                    f"Conflict detected with rigid attribute for column:{col} from rigid atribute {namerig} and typical attribute {name}")
                                not_tmp = Not(tmp_attr)
                                # Set up the probabilistic reasoning structure
                                combineds.is_a.append(not_tmp)

                                break

    def create_class(self, name, parent=Thing):
        with self.onto:
            return types.new_class(name, (parent,))

    def create_property(self, name):
        with self.onto:
            return types.new_class(name, (ObjectProperty,))

    def consistency(self):
        try:
            with self.onto:
                sync_reasoner_hermit(self.my_world)
                inconsistent_classes = list(self.my_world.inconsistent_classes())
                return len(inconsistent_classes) == 0
        except Exception as e:
            print(f"Error during consistency check: {e}")
            return False

    def is_consistent(self):
        return self.consistency()

    def save(self, path):
        self.onto.save(file=path)
        return True


if __name__ == '__main__':
    # Example usage
    print("First example with consistent data")
    typical = [('RAM:8', 0.6, True), ('CPU:i5-8i75u', 0.6, True)]
    rigid = [('RAM:-8', True), ('CPU:-i3', True), ('CPU:-r3', True), ('CPU:-r5', True)]
    _scene = ['0', '0']

    onto = ManageOntology(typical, rigid, _scene)
    onto.save("consistent_ontology.owl")
    consistency = onto.is_consistent()

    print(f"Consistency check result: {consistency}")
