
import pandas as pd
from pandas.core.interchange.dataframe_protocol import Column

from CreateOntology import *
if __name__ == '__main__':
    # Carica il file JSON in un DataFrame
    base_path = os.path.dirname(os.path.abspath(__file__))  # Get the current directory of the script
    prototype_path = os.path.join(base_path, '../Laptop_category_prototypes/Workstation.json')

    # Load the JSON file using the relative path
    df = pd.read_json(prototype_path)
    Workstation = df['Workstation']
    print(Workstation)
    # Crea una lista per gli attributi tipici con la struttura dei tuple
    tipical_attrs = []
    line = []
    ex_not_t = [("-attr1", True)]

    for column_name, Col in Workstation.items():  # Iterate through each column and its name
        for attributes, score in Col.items():
            # Aggiungi un nuovo tuple con l'attributo e il punteggio
            # Determina se l'attributo è negativo (qui si può aggiungere una logica per decidere se lo è)
            if score > 0.7:
                tipical_attrs.append((f"{column_name}:{attributes}", score, True))
            else:
                tipical_attrs.append((f"{column_name}:{attributes}", score, False))

    print(tipical_attrs)
    ontologia = ManageOntology(tipical_attrs, ex_not_t, [ '1' for i in range(len(tipical_attrs))])
    print(ontologia.is_consistent())
    # Assuming 'ontologia' is the object you want to print
    ontologia_content = str(ontologia)  # Convert the object to a string if it's not already a string

    # Specify the file path
    file_path = "prova.txt"
    # Write the content to the file
    file = open(file_path, "w", encoding="utf-8")
    file.write(ontologia_content)
    file.close()

    print(f"Ontologia content has been written to {file_path}")





