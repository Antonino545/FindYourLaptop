import json
import os

n_prop_negative = -2
n_prop = 40
n_prop_title=8
all_attributes= []
class Property:
    def __init__(self, name, prob, nItem, Col):
        self.name = name
        self.prob = prob
        self.nItem = nItem
        self.Col = Col

    def __str__(self):
        return f'   Column: {self.Col}, Name: {self.name}, Prob: {self.prob}, Count: {self.nItem}'

def getProperties(file, con_negative_rigide=False, con_negative_tipiche=False):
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

    if con_negative_rigide:
        list_negative_r = []
        for n in all_attributes:
            if (n[0] not in l_t) and (n[0] not in list_rigid):
                list_negative_r.append(n)
        for n_p in list_negative_r[:2]:
            list_rigid.append("-" + n_p[0])

    if con_negative_tipiche:
        last = list_typical[n_prop_negative:]
        list_typical = list_typical[:n_prop_negative]
        for el in last:
            p = Property("-" + el.name, 0.9, len(data) - 1, el.Col)
            list_typical.insert(0, p)

    return list_rigid, list_typical, len(data)


def createFileForCocos(head, modifier):
    head_file = f'../prototype_laptop/Laptop_category_prototypes/{head}'
    modifier_file = f'../prototype_laptop/Laptop_category_prototypes/{modifier}'

    list_head_rigid, list_head_typical, nCanzoniHead = getProperties(head_file, con_negative_tipiche=True)
    list_modifier_rigid, list_modifier_typical, nCanzoniModifier = getProperties(modifier_file, con_negative_tipiche=True)

    list_modifier_typical = list_modifier_typical[:n_prop]
    list_head_typical = list_head_typical[:n_prop]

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
        for p in list_head_rigid:
            if p.Col != previous_col:

                f.write(f"Col: {p.Col}\n")
                previous_col = p.Col
            f.write(f"  head, {p}\n")
        f.write("\n\n")

        # Write the 'modifier' properties with column headers as needed
        previous_col = None
        for p in list_modifier_rigid:
            if p.Col != previous_col:
                f.write(f"Col: {p.Col}\n")
                previous_col = p.Col
            f.write(f"  modifier, {p}\n")
        f.write("\n\n")

        # Write 'T(modifier)' properties with column headers as needed
        previous_col = None
        for prop in list_modifier_typical:
            if prop.Col != previous_col:
                f.write(f"Col: {prop.Col}\n")
                previous_col = prop.Col
            f.write(f"  T(modifier), {prop.name}, {prop.prob}, {prop.nItem}\n")
        f.write("\n")

        # Write 'T(head)' properties with column headers as needed
        previous_col = None
        for prop in list_head_typical:
            if prop.Col != previous_col:
                f.write(f"Col: {prop.Col}\n")
                previous_col = prop.Col
            f.write(f"  T(head), {prop.name}, {prop.prob}, {prop.nItem}\n")
        f.write("\n")


# Main : Lettura generi da associare creativamente tramite argomento di linea di comando, lettura proprietà dai file JSON, scrittura file per COCOS
if __name__ == '__main__':
    directory = '../prototype_laptop/Laptop_category_prototypes'

    # Ottieni la lista dei file JSON
    file_list = [file for file in os.listdir(directory) if file.endswith('.json')]
    for file in file_list:
        for file2 in file_list:
            if file != file2:
                createFileForCocos(file, file2)