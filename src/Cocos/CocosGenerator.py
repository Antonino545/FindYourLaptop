import json
import os
from  Property import Property
n_prop_negative = -2
n_prop_title=8
all_attributes= []

def getProperties(file):
    l_t = []
    list_rigid = []
    list_typical = []

    with open(file, 'r') as f:
        data = json.load(f)
        data_keys = list(data.keys())

        # Dictionary to track the count of properties for each column
        column_counts = {}
        for key in data_keys:
            Category = data[key]
            for Col in Category:
                ColString=str(Col)
                # Initialize the counter for the current column if not already present
                if Col not in column_counts:
                    column_counts[Col] = 0

                for attribute, score in Category[Col].items():
                    # Ensure no more than 8 properties are added for each column
                    if column_counts[Col] >= 8:
                        break

                    p = Property(attribute, score['score'], score['count'], ColString.capitalize())
                    list_typical.append(p)
                    l_t.append(p.name)

                    # Increment the counter for the current column
                    column_counts[Col] += 1


    return list_rigid, list_typical, len(data)


def createFileForCocos(head, modifier):
    head_file = f'../prototype_laptop/Laptop_category_prototypes/{head}'
    modifier_file = f'../prototype_laptop/Laptop_category_prototypes/{modifier}'

    list_head_rigid, list_head_typical, nCanzoniHead = getProperties(head_file)
    list_modifier_rigid, list_modifier_typical, nCanzoniModifier = getProperties(modifier_file)

    head = head.replace(".json", "")
    modifier = modifier.replace(".json", "")
    print(f'Crea file per COCOS: {head}, {modifier}')

    output_file = f"Cocos_prototype/{head}_{modifier}.txt"

    with open(output_file, "w") as f:
        f.write("#Title composizione\n")
        f.write(f"Title : {head}#{modifier}\n\n")
        f.write("#Concetto Principale\n")
        f.write(f"Head Concept Name : {head}\n")
        f.write(f"Head Concept Count : {nCanzoniHead}\n\n")
        f.write("#Concetto Modificatore\n")
        f.write(f"Modifier Concept Name : {modifier}\n")
        f.write(f"Modifier Concept Count : {nCanzoniModifier}\n\n")
        # Proprietà Dure -
        # Write the 'head' properties and include a single header for each column
        previous_col = None
        f.write("#Head Rigid Properties\n")

        for p in list_head_rigid:
            if p.Col != previous_col:

                f.write(f"Col: {p.Col}\n")
                previous_col = p.Col
            f.write(f"  head, {p}\n")
        f.write("\n\n")

        # Write the 'modifier' properties with column headers as needed
        previous_col = None
        f.write("#Modifier Rigid Properties\n")

        for p in list_modifier_rigid:
            if p.Col != previous_col:
                f.write(f"Col: {p.Col}\n")
                previous_col = p.Col
            f.write(f"  modifier, {p}\n")
        f.write("\n\n")

        # Write 'T(modifier)' properties with column headers as needed
        previous_col = None
        f.write("#Modifier Typical Properties\n")
        for prop in list_modifier_typical:
            if prop.Col != previous_col:
                f.write(f"Col: {prop.Col}\n")
                previous_col = prop.Col
            f.write(f"  T(modifier), {prop.name}, {prop.prob}, {prop.nItem}\n")
        f.write("\n")

        # Write 'T(head)' properties with column headers as needed
        previous_col = None
        f.write("#Head Typical Properties\n")
        for prop in list_head_typical:
            if prop.Col != previous_col:
                f.write(f"Col: {prop.Col}\n")
                previous_col = prop.Col
            f.write(f"  T(head), {prop.name}, {prop.prob}, {prop.nItem}\n")
        f.write("\n")


# Main : Lettura generi da associare creativamente tramite argomento di linea di comando, lettura proprietà dai file JSON, scrittura file per COCOS
if __name__ == '__main__':
    # Cocos_prototype directory is created in the same directory as the script
    if not os.path.exists('Cocos_prototype'):
        os.makedirs('Cocos_prototype')
    directory = '../prototype_laptop/Laptop_category_prototypes'

    # Ottieni la lista dei file JSON
    file_list = [file for file in os.listdir(directory) if file.endswith('.json')]
    for file in file_list:
        for file2 in file_list:
            if file != file2:
                createFileForCocos(file, file2)