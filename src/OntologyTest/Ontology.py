import os
import types
from random import randint

from owlready2 import Not, onto_path, World, sync_reasoner_hermit, Thing, ObjectProperty, sync_reasoner


class ManageOntology:
    """
    A comprehensive class for managing ontologies with dynamic class and property creation.

    This class supports creating ontologies with:
    - Head and modifier classes
    - Typical and rigid attributes
    - Consistency checking
    - Negation support
    """

    def __init__(self, typical_attrs, rigid_attrs, line):
        """
        Initialize the ontology with given attributes.

        Args:
            typical_attrs (list): List of typical attributes with probability
            rigid_attrs (list): List of rigid attributes
            line (list): Line configuration for typical attributes
        """
        self.typical_attrs = typical_attrs
        self.rigid_attrs = rigid_attrs
        self.line = line

        # Set up ontology path and world
        onto_path.append(os.path.dirname(os.path.abspath(__file__)))
        self.my_world = World()
        self.onto = self.my_world.get_ontology(
            f"http://www.example.org/onto.owl#{randint(0, 99)}"
        )

        # Create ontology structure
        with self.onto:
            self._initialize_ontology_structure()

    def _initialize_ontology_structure(self):
        """Create base classes and add attributes to the ontology."""
        self.head = self.create_class('head')
        self.modifier = self.create_class('modifier')

        self._add_rigid_attrs()
        self._add_typical_attrs()

        self.combined = self.create_class('combined')
        self.combined.equivalent_to.append(self.head & self.modifier)

        self._add_typical_combined_attrs()

        # Create an individual instance of the combined class
        self.ind = self.combined("ind")

    def parse_attribute(self, attr):
        """
        Parse an attribute string, handling negation.

        Args:
            attr (str): Attribute string in format 'column:name'

        Returns:
            tuple: (column, name, is_negated)
        """
        parts = attr.split(':')
        col, name = parts[0], parts[1]

        is_negated = name.startswith('-')
        name = name[1:] if is_negated else name

        return col, name, is_negated

    def is_consistent(self):
        """
        Check the consistency of the ontology.

        Returns:
            bool: True if consistent, False otherwise
        """
        # Group typical attributes by column
        typical_by_col = {}
        for attr, _, _ in self.typical_attrs:
            col, name, _ = self.parse_attribute(attr)
            typical_by_col.setdefault(col, []).append(name)

        # Check rigid attributes against typical
        for attr, _ in self.rigid_attrs:
            col, name, _ = self.parse_attribute(attr)

            if col in typical_by_col and name not in typical_by_col[col]:
                return False

        # Additional consistency check using reasoner
        try:
            with self.onto:
                sync_reasoner(self.my_world)
        except Exception:
            return False

        return True

    def _add_rigid_attrs(self):
        """Add strong (rigid) properties to the ontology."""
        for attr, is_head in self.rigid_attrs:
            col, name, is_negated = self.parse_attribute(attr)

            tmp_attr = self.create_class(name.replace(' ', '_'), col)

            if is_negated:
                tmp_attr = Not(tmp_attr)

            # Add to appropriate class based on is_head flag
            target_class = self.head if is_head else self.modifier
            target_class.is_a.append(tmp_attr)

    def _add_typical_attrs(self):
        """Add typical properties to the ontology with probabilistic reasoning."""
        for i, (attr, prob, is_head) in enumerate(self.typical_attrs):
            col, name, is_negated = self.parse_attribute(attr)

            tmp_attr = self.create_class(name.replace(' ', '_'), col)

            if is_negated:
                tmp_attr = Not(tmp_attr)

            # Different handling for head and modifier
            if is_head:
                self._add_typical_head_attr(col, tmp_attr)
            else:
                self._add_typical_modifier_attr(col, tmp_attr)

    def _add_typical_head_attr(self, col, tmp_attr):
        """Add typical head attributes with advanced reasoning."""
        head1 = self.create_class('head1', col)
        heads = self.create_class('heads', col)
        not_head1 = self.create_class('not_head1', col)

        heads.equivalent_to.append(self.head & head1)
        not_head1.equivalent_to.append(Not(head1))
        head_r = self.create_property('head_R')

        heads.is_a.append(tmp_attr)
        head1.is_a.append(head_r.only(Not(self.head) & head1))
        not_head1.is_a.append(head_r.some(self.head & head1))

    def _add_typical_modifier_attr(self, col, tmp_attr):
        """Add typical modifier attributes with advanced reasoning."""
        modifier1 = self.create_class('modifier1', col)
        modifiers = self.create_class('modifiers', col)
        not_modifier1 = self.create_class('not_modifier1', col)

        modifiers.equivalent_to.append(self.modifier & modifier1)
        not_modifier1.equivalent_to.append(Not(modifier1))
        modifier_r = self.create_property('modifier_R')

        modifiers.is_a.append(tmp_attr)
        modifier1.is_a.append(modifier_r.only(Not(self.modifier) & modifier1))
        not_modifier1.is_a.append(modifier_r.some(self.modifier & modifier1))

    def _add_typical_combined_attrs(self):
        """Add typical combined properties to the ontology."""
        for i, (x, _, _) in enumerate(self.typical_attrs):
            if self.line[i] == '1':
                col, name, is_negated = self.parse_attribute(x)

                tmp_attr = self.create_class(name.replace(' ', '_'), col)

                if is_negated:
                    tmp_attr = Not(tmp_attr)

                combined1 = self.create_class('combined1', col)
                combineds = self.create_class('combineds', col)
                not_combined1 = self.create_class('not_combined1', col)

                combineds.equivalent_to.append(self.combined & combined1)
                not_combined1.equivalent_to.append(Not(combined1))
                combined_r = self.create_property('combined_R')

                combineds.is_a.append(tmp_attr)
                combined1.is_a.append(combined_r.only(Not(self.combined) & combined1))
                not_combined1.is_a.append(combined_r.some(self.combined & combined1))

    def create_class(self, name, col=None, parent=Thing):
        """
        Dynamically create a class in the ontology.

        Args:
            name (str): Name of the class
            col (str, optional): Associated column name
            parent (class, optional): Parent class, defaults to Thing

        Returns:
            class: Newly created class
        """
        with self.onto:
            new_class = types.new_class(name, (parent,))
            if col:
                col_property = self.create_property("associated_column")
                new_class.is_a.append(col_property.value(col))
        return new_class

    def create_property(self, name):
        """
        Dynamically create a property in the ontology.

        Args:
            name (str): Name of the property

        Returns:
            ObjectProperty: Newly created property
        """
        with self.onto:
            new_prop = types.new_class(name, (ObjectProperty,))
        return new_prop


if __name__ == "__main__":
    # Example usage and test case
    typical_attrs = [
        ("CPU:i7", 0.9, True),
        ("RAM:16GB", 0.8, False),
        ("GPU:GTX1080", 0.7, True)
    ]
    rigid_attrs = [("SO:mac-os", True)]
    print("Creating ontology...")
    print("Typical attributes:", typical_attrs)
    print("Rigid attributes:", rigid_attrs)

    onto = ManageOntology(typical_attrs, rigid_attrs, ['1', '1', '1'])
    print("Consistent:", onto.is_consistent())
    print("Ontology created successfully!")