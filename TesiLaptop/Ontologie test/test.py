
import pandas as pd
from pandas.core.interchange.dataframe_protocol import Column

from Ontology import *
if __name__ == '__main__':
    # Carica il file JSON in un DataFrame
    prototype_path =  '../CreatePrototypes/Laptop_category_prototypes/Workstation.json'

    # Load the JSON file using the relative path
    df = pd.read_json(prototype_path)
    Workstation = df['Workstation']
    # Crea una lista per gli attributi tipici con la struttura dei tuple
    tipical_attrs = []
    line = []
    ex_not_t = [("-CPU Model:i3", True) ,("-CPU Model:i5",True),('CPU Model:i7',True)]
    for column_name, Col in Workstation.items():  # Iterate through each column and its name
        for attributes, score in Col.items():
            # Aggiungi un nuovo tuple con l'attributo e il punteggio
            # Determina se l'attributo è negativo (qui si può aggiungere una logica per decidere se lo è)
            if score > 0.7:
                tipical_attrs.append((f"{column_name}:{attributes}", round(score, 2), True))
            else:
                tipical_attrs.append((f"{column_name}:{attributes}", round(score, 2), False))

    ontologia = ManageOntology("Workstation",tipical_attrs, ex_not_t, [ '1' for i in range(len(tipical_attrs))])
    print("L'ontologia è consistente?")
    print(ontologia.is_consistent())
    # Assuming 'ontologia' is the object you want to print
    ontologia_content = str(ontologia)  # Convert the object to a string if it's not already a string

    # Specify the file path
    file_path = "Workstation.owl"
    # Write the content to the file
    file = open(file_path, "w", encoding="utf-8")
    file.write(ontologia_content)
    file.close()

    print(f"Ontologia content has been written to {file_path}")





