from owlready2 import *
import os
import types
from random import randint
import subprocess


class ManageOntology:
    """A comprehensive class for dynamic ontology management and reasoning.

    This class provides functionality for creating, manipulating, and analyzing ontologies
    with support for adding typical and rigid attributes, consistency checking, and saving.

    Attributes:
        attrs (List[Tuple]): List of rigid attributes for the ontology.
        tipical_attrs (List[Tuple]): List of typical attributes with probabilities.
        line (List[str]): Scenario flags for attribute consideration.
        columns (List[str]): Predefined columns for attribute classification.
    """

    def __init__(self, tipical_attrs, attrs, scene):
        """Initialize a new ontology management instance.

        Args:
            tipical_attrs (List[Tuple]): Typical attributes with format:
                [(column:attribute, probability, is_head), ...]
                Example: [("CPU:i7", 0.9, True)]
            attrs (List[Tuple]): Rigid attributes with format:
                [(column:attribute, is_head), ...]
                Example: [("OS:-mac-os", True)]
            scene (List[str]): Scenario flags for attribute consideration.
        """
        self.attrs = attrs
        self.tipical_attrs = tipical_attrs
        self.line = scene

        # Set up ontology path and world
        onto_path.append(os.path.dirname(os.path.abspath(__file__)))
        self.my_world = World()
        self.onto = self.my_world.get_ontology(f"http://www.example.org/onto.owl#{randint(0, 99)}")

        # Create base classes
        self.head = self.create_class('head')
        self.modifier = self.create_class('modifier')

        # Define standard columns
        self.columns = [
            'DiskCapacity', 'CPU', 'GPU', 'OS',
            'ItemWeight', 'Resolution', 'RAM',
            'Length', 'Width', 'Height',
            'DedicatedGPU', 'ScreenSize'
        ]

        # Create column classes
        self.ColumClass = [
            (column, self.create_class(column)) for column in self.columns
        ]

        # Add attributes
        self.add_attrs()
        self.add_tipical_attrs()

        # Create combined class
        self.combined = self.create_class('combined')
        self.combined.equivalent_to.append(self.head & self.modifier)

        # Add typical combined attributes
        self.add_tipical_combined_attrs()

        # Create individual
        self.ind = self.combined("ind")

    def add_attrs(self):
        """Add strong (rigid) attributes to the ontology.

        Processes and adds attributes to head or modifier classes,
        handling attribute negation and column-based classification.
        """
        for x, y in self.attrs:
            col, attrs = x.split(':')

            # Create attribute class, handling negation and space replacement
            tmp_attr = self.create_class(
                (attrs.replace(' ', '_') if attrs[0] != '-'
                 else attrs[1:].replace(' ', '_')),
                parent=self.ColumClass[self.columns.index(col)][1]
            )

            # Handle negation
            if attrs[0] == '-':
                tmp_attr = Not(tmp_attr)

            # Assign to head or modifier
            if y:
                self.head.is_a.append(tmp_attr)
            else:
                self.modifier.is_a.append(tmp_attr)

    def add_tipical_attrs(self):
        """Add typical attributes with probabilistic reasoning.

        Processes typical attributes, creating complex ontological
        relationships using Owlready2's reasoning capabilities.
        """
        for i in range(len(self.tipical_attrs)):
            x, y, z = self.tipical_attrs[i]
            col, attrs = x.split(':')

            # Create attribute class
            tmp_attr = self.create_class(
                (attrs.replace(' ', '_') if attrs[0] != '-'
                 else attrs[1:].replace(' ', '_')),
                parent=self.ColumClass[self.columns.index(col)][1]
            )

            # Handle negation
            if attrs[0] == '-':
                tmp_attr = Not(tmp_attr)

            # Head-specific typical attribute processing
            if z:
                head1 = self.create_class('head1')
                heads = self.create_class('heads')
                not_head1 = self.create_class('not_head1')

                heads.equivalent_to.append(self.head & head1)
                not_head1.equivalent_to.append(Not(head1))
                head_r = self.create_property('head_R')
                heads.is_a.append(tmp_attr)
                head1.is_a.append(head_r.only(Not(self.head) & head1))
                not_head1.is_a.append(head_r.some(self.head & head1))

            # Modifier-specific typical attribute processing
            if not z:
                modifier1 = self.create_class('modifier1')
                modifiers = self.create_class('modifiers')
                not_modifier1 = self.create_class('not_modifier1')

                modifiers.equivalent_to.append(self.modifier & modifier1)
                not_modifier1.equivalent_to.append(Not(modifier1))
                modifier_r = self.create_property('modifier_R')

                modifiers.is_a.append(tmp_attr)
                modifier1.is_a.append(modifier_r.only(
                    Not(self.modifier) & modifier1))
                not_modifier1.is_a.append(modifier_r.some(
                    self.modifier & modifier1))

    def add_tipical_combined_attrs(self):
        """Add typical attributes to the combined class.

        This method processes typical attributes for the combined class, creating
        complex ontological relationships by evaluating each typical attribute and
        checking if it conflicts with any rigid attribute within the same column.

        It then creates new classes and relationships based on these evaluations.
        Attributes are added to the ontology, and the combined class relationships
        are formed according to whether an attribute is negated or not.

        The steps include:
        1. Iterating over all typical attributes (`self.tipical_attrs`).
        2. Checking if the corresponding scenario flag is '1' (enabled).
        3. For each typical attribute, it checks if there is a conflicting rigid attribute in the same column.
           If a conflict is found, the attribute is negated and added to either `ishead` or `modifier` classes.
        4. If no conflict is found, the typical attribute is added to the combined class.
        5. The ontology is updated with logical reasoning based on these relationships, ensuring that typical
           attributes can co-exist with other attributes in the ontology.
        6. Each new attribute relationship is created using equivalent class definitions and object properties.

        Returns:
            None
        """
        for i in range(len(self.tipical_attrs)):
            # Check if the typical attribute is enabled (flag == '1')
            if self.line[i] == '1':
                # Retrieve the current typical attribute and its details
                name, prob, ishead = self.tipical_attrs[i]
                print(name, prob, ishead)
                col, attrs = name.split(':')  # Extract column and attribute name

                # Iterate through rigid attributes to check for conflicts in the same column
                for name in self.attrs:
                    col2, attrs2 = name[0].split(':')  # Extract column and attribute name from rigid attributes
                    if col == col2:  # Check if columns match
                        # If the attributes conflict, negate the typical attribute
                        if attrs != attrs2:
                            print(f"Conflict found: {name}")
                            not_tmp_attr = self.create_class(attrs,
                                                             parent=self.ColumClass[self.columns.index(col2)][1])
                            not_tmp_attrt = Not(not_tmp_attr)  # Negate the conflicting attribute

                            # Add the negated attribute to the correct class (ishead or modifier)
                            if name[1]:
                                self.head.is_a.append(not_tmp_attrt)
                            else:
                                self.modifier.is_a.append(not_tmp_attrt)

                # Create the class for the typical attribute
                tmp_attr = self.create_class(
                    (attrs.replace(' ', '_') if attrs[0] != '-'
                     else attrs[1:].replace(' ', '_')),  # Handle negation by removing '-' prefix
                    parent=self.ColumClass[self.columns.index(col)][1]  # Assign it to the correct column
                )

                # Handle negation of the attribute if necessary
                if attrs[0] == '-':
                    tmp_attr = Not(tmp_attr)

                # Create classes representing combined relationships
                combined1 = self.create_class('combined1')
                combineds = self.create_class('combineds')
                not_combined1 = self.create_class('not_combined1')

                # Define equivalences between the combined class and its variants
                combineds.equivalent_to.append(self.combined & combined1)
                not_combined1.equivalent_to.append(Not(combined1))

                # Create a property for the combined relationship
                combined_r = self.create_property('combined_R')

                # Add the typical attribute to the combined class
                combineds.is_a.append(tmp_attr)
                combined1.is_a.append(combined_r.only(Not(self.combined) & combined1))
                not_combined1.is_a.append(combined_r.some(self.combined & combined1))

    def is_consistent(self):
        """Check the consistency of the ontology.

        Returns:
            bool: True if the ontology is consistent, False otherwise.
        """
        return self.consistency()

    def consistency(self):
        """
        Perform consistency check using Owlready2's reasoning capabilities.

        Checks for logical inconsistencies in the ontology classes.

        Returns:
            bool: False if inconsistencies are found, True otherwise.
        """
        try:
            with self.onto:
                # Sync reasoner to perform logical inference
                sync_reasoner_hermit(self.my_world)

                # Check for explicitly inconsistent classes
                inconsistent_classes = list(self.my_world.inconsistent_classes())

                # If any inconsistent classes are found, print and return False
                if inconsistent_classes:
                    print("Inconsistent classes found:")
                    for cls in inconsistent_classes:
                        print(cls)
                    return False

                return True

        except Exception as e:
            print(f"Consistency check error: {e}")
            return False

    def create_class(self, name, parent=Thing):
        """Dynamically create a new class in the ontology.

        Args:
            name (str): Name of the new class.
            parent (owlready2.Thing, optional): Parent class. Defaults to Thing.

        Returns:
            type: Newly created class.
        """
        with self.onto:
            new_class = types.new_class(name, (parent,))
        return new_class

    def create_property(self, name):
        """Dynamically create a new object property in the ontology.

        Args:
            name (str): Name of the new property.

        Returns:
            type: Newly created object property.
        """
        with self.onto:
            new_prop = types.new_class(name, (ObjectProperty,))
        return new_prop

    def save(self, path):
        """Save the ontology to a file.

        Args:
            path (str): File path to save the ontology.

        Returns:
            bool: True if save is successful.
        """
        self.onto.save(file=path, format="rdfxml")
        return True

if __name__ == '__main__':
    # Example usage
    print("First example with consistent data")
    typical = [
        ("CPU:i7", 0.9, True),
        ("GPU:GTX 1080", 0.8, False),
        ("RAM:16GB", 0.7, True),
        ("Resolution:1920x1080", 0.6, False),
        ("ItemWeight:thisck", 0.6,False)

    ]
    rigid = [
        ("OS:mac-os", True),
        ("ItemWeight:thick", False)
    ]
    scene = ['1', '0', '1', '0', '0']

    ontology_manager = ManageOntology(typical, rigid, scene)
    consistency = ontology_manager.is_consistent()

    print(f"Ontology consistency: {consistency}")
    print("Second example now with inconsistent data")
    scene2=['1', '1', '1', '1', '1']
    onto2= ManageOntology(typical, rigid, scene2)
    consistency2 = onto2.is_consistent()
    print(f"Ontology consistency: {consistency2}")