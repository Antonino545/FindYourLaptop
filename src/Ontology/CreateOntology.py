from owlready2 import *
import os, types
from random import randint

from src.Cocos.CocosReader import read_cocos_file


# Classe per la gestione delle ontologie
# Inizialmente salva i dati e crea una nuova ontologia
# in seguito crea due nuove classi nell'ontologia: head e modifier
# aggiunge a head e modifier tutti gli attributi, distinguendo tra proprietà forti e tipiche
# rende equivalenti head e modifier e in seguito crea un individuo di queste classi.
# NB!! Questa classe mette anche a disposizione un metodo per controllare la consistenza dell'ontologia

class ManageOntology:

    def __init__(self, tipical_attrs, attrs, line):

        self.attrs = attrs
        self.tipical_attrs = tipical_attrs
        self.line = line

        onto_path.append(os.path.dirname(os.path.abspath(__file__)))
        self.my_world = World()
        self.onto = self.my_world.get_ontology("http://www.example.org/onto.owl#" + str(randint(0, 99)))

        self.head = self.create_class('head')
        self.modifier = self.create_class('modifier')
        self.columns = [
            'DiskCapacity', 'CPU', 'GPU', 'OS',
            'ItemWeight', 'Resolution', 'RAM', 'Length', 'Width', 'Height', 'DedicatedGPU', 'ScreenSize'
        ]
        self.ColumClass = []
        for column in self.columns:
            self.ColumClass.append((column, self.create_class(column)))
        self.add_attrs()
        self.add_tipical_attrs()

        self.combined = self.create_class('combined')
        self.combined.equivalent_to.append(self.head & self.modifier)

        self.add_tipical_combined_attrs()

        self.ind = self.combined("ind")
        # close_world(self.my_world)

    # Metodo per aggiungere le proprietà forti all'ontologia
    # Per ogni attributo da aggiungere :
    #   Crea un attributo temporaneo e, se ha un '-' davanti, lo nega
    #   Dopo di che a seconda che sia dell'head o del modifier
    #    lo aggiunge al concetto corretto
    def add_attrs(self):
        for x, y in self.attrs:
            col, attrs = x.split(':')

            tmp_attr = self.create_class(
                (attrs.replace(' ', '_') if attrs[0] != '-'
                 else attrs[1:].replace(' ', '_')), parent=self.ColumClass[self.columns.index(col)][1])

            if attrs[0] == '-':
                tmp_attr = Not(tmp_attr)

            if y:
                self.head.is_a.append(tmp_attr)
            else:
                self.modifier.is_a.append(tmp_attr)

    # Per ogni attributo da aggiungere :
    #   Controlla che sulla linea dello scenario, l'attributo sia davvero considerato (== '1')
    #   Crea l'attributo e lo nega in caso il primo carattere sia '-'
    #   Dopo aggiunge l'attributo (creando tutte le relazioni implicite nella tipicalità)
    #    alla head o al modifier, come specificato dall'input
    def add_tipical_attrs(self):

        for i in range(len(self.tipical_attrs)):

            # if self.line[i] == '1' :

            x, y, z = self.tipical_attrs[i]
            col, attrs = x.split(':')
            tmp_attr = self.create_class(
                (attrs.replace(' ', '_') if attrs[0] != '-'
                 else attrs[1:].replace(' ', '_')), parent=self.ColumClass[self.columns.index(col)][1])

            if attrs[0] == '-':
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
                modifier1.is_a.append(modifier_r.only(
                    Not(self.modifier) & modifier1))
                not_modifier1.is_a.append(modifier_r.some(
                    self.modifier & modifier1))

    def add_tipical_combined_attrs(self):

        for i in range(len(self.tipical_attrs)):

            if self.line[i] == '1':

                x, y, z = self.tipical_attrs[i]
                col, attrs = x.split(':')

                tmp_attr = self.create_class(
                    (attrs.replace(' ', '_') if attrs[0] != '-'
                     else attrs[1:].replace(' ', '_')), parent=self.ColumClass[self.columns.index(col)][1])
                if attrs[0] == '-':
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

    # Metodo che si appoggia ad un metodo ausialiario che controlla la consistenza
    # dell'ontologia affidandosi al reasoner Hermit
    def is_consistent(self):
        return self.consistency()

    def consistency(self):
        try:
            with self.onto:
                sync_reasoner(self.my_world)
        except subprocess.CalledProcessError as inst:
            return False
        except:
            return False

        return True

        # Metodo per creare classi nell'ontologia in modo dinamico

    def create_class(self, name, parent=Thing):

        with self.onto:
            new_class = types.new_class(name, (parent,))
        return new_class

    # Metodo per creare proprietà nell'ontologia in modo dinamico
    def create_property(self, name):

        with self.onto:
            new_prop = types.new_class(name, (ObjectProperty,))
        return new_prop
    def save(self,path):
        self.onto.save(file=path, format="rdfxml")
        return True

if __name__ == "__main__":
    # Example usage and test case
    typical_attrs = [("CPU:i7", 0.9, True), ("RAM:16GB", 0.8, False), ("GPU:GTX1080", 0.7, True)]

    rigid_attrs = [("OS:-mac-os", True)]

    onto = ManageOntology(typical_attrs, rigid_attrs, ['1, 1', '1, 1', '1, 1','1'])

    print("Consistent:", onto.is_consistent())
    print("Ontology saved:", onto.save())
    print("Se vuoi visualizzare l'ontologia, apri il file onto.owl con https://service.tib.eu/webvowl/")
    print("Ontology created successfully!")




