from owlready2 import *
import os,types
from random import randint

#Classe per la gestione delle ontologie
# Inizialmente salva i dati e crea una nuova ontologia
# in seguito crea due nuove classi nell'ontologia: head e modifier
# aggiunge a head e modifier tutti gli attributi, distinguendo tra proprietà forti e tipiche
# rende equivalenti head e modifier e in seguito crea un individuo di queste classi.
# NB!! Questa classe mette anche a disposizione un metodo per controllare la consistenza dell'ontologia

class ManageOntology:
    """Class to manage ontologies by creating and manipulating classes and properties."""

    def __init__(self, name, tipical_attrs, attrs, line):
        """Initializes a new ontology with the specified concepts.

        Args:
        name (str): The name of the ontology.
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
        self.onto.name = name
        self.head = self.create_class('head')
        self.modifier = self.create_class('modifier')

        self.add_attrs()
        self.add_tipical_attrs()

        self.combined = self.create_class('combined')
        self.combined.equivalent_to.append(self.head & self.modifier)

        self.add_tipical_combined_attrs()

        self.ind = self.combined("ind")
        # close_world(self.my_world)

    def add_attrs(self):
        """
        Adds strong properties to the ontology.

        For each attribute to be added:
        - Creates a temporary attribute and negates it if it has a '-' in front.
        - Adds it to the correct concept (head or modifier) based on the input.
        """
        for x, y in self.attrs:
            tmp_attr = self.create_class(
                (x.replace(' ', '_') if len(x) > 0 and x[0] != '-' else x[1:].replace(' ', '_'))
            )

            if len(x) > 0 and x[0] == '-':
                tmp_attr = Not(tmp_attr)

            if y:
                self.head.is_a.append(tmp_attr)
            if not y:
                self.modifier.is_a.append(tmp_attr)

    def add_tipical_attrs(self):
        """
        Adds typical properties to the ontology.

        For each attribute to be added:
        - Checks if the attribute is considered on the scenario line (== '1').
        - Creates the attribute and negates it if the first character is '-'.
        - Adds the attribute to the head or modifier, creating all implicit relations.
        """
        for i in range(len(self.tipical_attrs)):
            x, y, z = self.tipical_attrs[i]
            tmp_attr = self.create_class(
                (x.replace(' ', '_') if x[0] != '-' else x[1:].replace(' ', '_'))
            )

            if x[0] == '-':
                tmp_attr = Not(tmp_attr)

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

            if not z:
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
        - Creates the attribute and negates it if the first character is '-'.
        - Adds the attribute to the combined class, creating all implicit relations.
        """
        for i in range(len(self.tipical_attrs)):
            if self.line[i] == '1':
                x, y, z = self.tipical_attrs[i]
                tmp_attr = self.create_class(
                    (x.replace(' ', '_') if x[0] != '-' else x[1:].replace(' ', '_'))
                )

                if x[0] == '-':
                    tmp_attr = Not(tmp_attr)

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

    def __str__(self):
        """
        Returns a string representation of the ontology in the specified format.

        Format:
        Title: [ontology name]
        Head Concept Name: [head name]
        Modifier Concept Name: [modifier name]
        Attributes:
            [concept, attribute]
        Tipical Attributes:
            [T(concept), attribute, weight]

        Returns:
            str: Formatted string representation of the ontology
        """
        result = [
            f"Title: {self.onto.name}\n",
            f"Head Concept Name: {self.head.name}\n",
            f"Modifier Concept Name: {self.modifier.name}\n",
            "# if start with '-' is a negation",
            "\nAttributes:"
        ]

        head = [f"head, {attr}" for attr, is_head in self.attrs if is_head]
        modifier = [f"modifier, {attr}" for attr, is_head in self.attrs if not is_head]
        result.extend(head + modifier)

        result.append("\nTipical Attributes:")
        typical_attrs = [
            f"T({'head' if is_head else 'modifier'}),{attr},{weight}"
            for attr, weight, is_head in self.tipical_attrs
        ]
        result.extend(typical_attrs)

        return "\n".join(result)
