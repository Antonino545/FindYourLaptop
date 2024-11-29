"""
Adapted from DENOTER and adjusted for functionality with columns formatted as Colonne:Atributo
"""
from owlready2 import *
import os, types
from random import randint

class ManageOntology:
    """Class to manage ontologies by creating and manipulating classes and properties."""

    def __init__(self, tipical_attrs, attrs, line):
        """Initializes a new ontology with the specified concepts.

        Args:
        tipical_attrs (list): List of tuples (name, value, is_head) where:
            - name (str): Name of the attribute (can start with '-' for negation)
            - value (float): Weight of the typical attribute between 0 and 1
            - is_head (bool): True if the attribute is of head, False if of modifier
        attrs (list): List of tuples (name, is_head) where:
            - name (str): Name of the attribute (can start with '-' for negation)
            - is_head (bool): True if the attribute is of head, False if of modifier
        line (list): List of '1' and '0' where:
            - '1': includes the corresponding typical attribute in combined
            - '0': excludes the corresponding typical attribute from combined
        """
        self.attrs = attrs
        self.tipical_attrs = tipical_attrs
        self.line = line

        onto_path.append(os.path.dirname(os.path.abspath(__file__)))
        self.my_world = World()
        self.onto = self.my_world.get_ontology("http://www.example.org/onto.owl#" + str(randint(0, 99)))
        self.head = self.create_class('head')
        self.modifier = self.create_class('modifier')

        self.add_attrs()
        self.add_tipical_attrs()

        self.combined = self.create_class('combined')
        self.combined.equivalent_to.append(self.head & self.modifier)

        self.add_tipical_combined_attrs()

        self.ind = self.combined("ind")

    def add_attrs(self):
        """
        Adds strong properties to the ontology.

        For each attribute to be added:
        - Creates a temporary attribute and negates it if the first character after ':' is '-'.
        - Adds it to the correct concept (head or modifier) based on the input.
        """
        for attr, is_head in self.attrs:
            # Separate the attribute into name and value part after ':'
            parts = attr.split(':')
            if len(parts) == 2 and parts[1][0] == '-':
                attr_name = parts[0] + ':' + parts[1][1:]  # Remove the '-' for the attribute name
                tmp_attr = self.create_class(attr_name.replace(' ', '_'))
                tmp_attr = Not(tmp_attr)
            else:
                tmp_attr = self.create_class(attr.replace(' ', '_'))

            # Add the attribute to the appropriate class
            if is_head:
                self.head.is_a.append(tmp_attr)
            else:
                self.modifier.is_a.append(tmp_attr)

    def add_tipical_attrs(self):
        """
        Adds typical properties to the ontology.

        For each attribute to be added:
        - Checks if the attribute is considered on the scenario line (== '1').
        - Creates the attribute and negates it if the first character after ':' is '-'.
        - Adds the attribute to the head or modifier, creating all implicit relations.
        """
        for i in range(len(self.tipical_attrs)):
            attr, prob, is_head = self.tipical_attrs[i]
            parts = attr.split(':')
            if len(parts) == 2 and parts[1][0] == '-':
                attr_name = parts[0] + ':' + parts[1][1:]  # Remove the '-' for the attribute name
                tmp_attr = self.create_class(attr_name.replace(' ', '_'))
                tmp_attr = Not(tmp_attr)
            else:
                tmp_attr = self.create_class(attr.replace(' ', '_'))

            if is_head:
                head1 = self.create_class('head1')
                heads = self.create_class('heads')
                not_head1 = self.create_class('not_head1')

                heads.equivalent_to.append(self.head & head1)
                not_head1.equivalent_to.append(Not(head1))
                head_r = self.create_property('head_R')

                heads.is_a.append(tmp_attr)
                head1.is_a.append(head_r.only(Not(self.head) & head1))
                not_head1.is_a.append(head_r.some(self.head & head1))

            if not is_head:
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
        """
        Adds typical combined properties to the ontology.

        For each attribute to be added:
        - Checks if the attribute is considered on the scenario line (== '1').
        - Creates the attribute and negates it if the first character after ':' is '-'.
        - Adds the attribute to the combined class, creating all implicit relations.
        """
        for i in range(len(self.tipical_attrs)):
            if self.line[i] == '1':
                x, y, z = self.tipical_attrs[i]
                parts = x.split(':')
                if len(parts) == 2 and parts[1][0] == '-':
                    attr_name = parts[0] + ':' + parts[1][1:]  # Remove the '-' for the attribute name
                    tmp_attr = self.create_class(attr_name.replace(' ', '_'))
                    tmp_attr = Not(tmp_attr)
                else:
                    tmp_attr = self.create_class(x.replace(' ', '_'))

                combined1 = self.create_class('combined1')
                combineds = self.create_class('combineds')
                not_combined1 = self.create_class('not_combined1')

                combineds.equivalent_to.append(self.combined & combined1)
                not_combined1.equivalent_to.append(Not(combined1))
                combined_r = self.create_property('combined_R')

                combineds.is_a.append(tmp_attr)
                combined1.is_a.append(combined_r.only(Not(self.combined) & combined1))
                not_combined1.is_a.append(combined_r.some(self.combined & combined1))

    def is_consistent(self):
        """
        Checks the consistency of the ontology using the Hermit reasoner.

        Returns:
            bool: True if the ontology is consistent, False otherwise.
        """
        return self.consistency()

    def consistency(self):
        """
        Auxiliary method to check the consistency of the ontology.

        Returns:
            bool: True if the ontology is consistent, False otherwise.
        """
        try:
            with self.onto:
                sync_reasoner(self.my_world)
        except subprocess.CalledProcessError as inst:
            return False
        except:
            return False

        return True

    def create_class(self, name, parent=Thing):
        """
        Creates a class in the ontology dynamically.

        Args:
            name (str): The name of the class.
            parent (Thing): The parent class. Defaults to Thing.

        Returns:
            types.new_class: The newly created class.
        """
        with self.onto:
            new_class = types.new_class(name, (parent,))
        return new_class

    def create_property(self, name):
        """
        Creates a property in the ontology dynamically.

        Args:
            name (str): The name of the property.

        Returns:
            types.new_class: The newly created property.
        """
        with self.onto:
            new_prop = types.new_class(name, (ObjectProperty,))
        return new_prop

if __name__ == "__main__":
    ex_t = [("CPU:i7", 0.9, True), ("RAM:16GB", 0.8, False), ("GPU:GTX1080", 0.7, True)]
    ex_not_t = [("CPU:-i7", True)]

    x = ManageOntology(ex_t, ex_not_t, ['1', '0', '1'])
    print(x.is_consistent())

    j = ManageOntology(ex_t, ex_not_t, ['1', '1', '1'])
    print(j.is_consistent())
