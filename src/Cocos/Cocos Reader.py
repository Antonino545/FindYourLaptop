import json
from Property import Property

def readCocosFile(file_path):
    """
    Reads a COCOS file and extracts its contents into a structured dictionary.

    Args:
        file_path (str): Path to the COCOS file.

    Returns:
        dict: A dictionary containing the extracted sections and their data.
    """
    data = {
        "title": None,
        "head_concept": {
            "name": None,
            "count": None,
            "rigid_properties": {},
            "typical_properties": {}
        },
        "modifier_concept": {
            "name": None,
            "count": None,
            "rigid_properties": {},
            "typical_properties": {}
        }
    }

    current_section = None
    current_column = None

    with open(file_path, 'r') as file:
        for line in file:
            line = line.strip()

            # Skip empty lines
            if not line:
                continue

            # Detect sections and titles
            if line.startswith("#Title composizione"):
                current_section = "title"
            elif line.startswith("#Concetto Principale"):
                current_section = "head_concept"
            elif line.startswith("#Concetto Modificatore"):
                current_section = "modifier_concept"
            elif line.startswith("Col: "):
                current_column = line.replace("Col: ", "")
            elif line.startswith("#Modifier Rigid Properties"):
                print("modifier_rigid_properties")
                current_section = "modifier_rigid_properties"
            elif line.startswith("#Head Rigid Properties"):
                print("head_rigid_properties")
                current_section = "head_rigid_properties"
            elif line.startswith("#Modifier Typical Properties"):
                print("modifier_typical_properties")
                current_section = "modifier_typical_properties"
            elif line.startswith("#Head Typical Properties"):
                print("head_typical_properties")
                current_section = "head_typical_properties"
            else:
                # Parse content based on the current section
                if current_section == "title":
                    if line.startswith("Title :"):
                        data["title"] = line.split(" : ")[1].strip()
                elif current_section in ["head_concept", "modifier_concept"]:
                    if line.startswith("Head Concept Name :"):
                        data["head_concept"]["name"] = line.split(": ")[1].strip()
                    elif line.startswith("Head Concept Count :"):
                        data["head_concept"]["count"] = int(line.split(": ")[1].strip())
                    elif line.startswith("Modifier Concept Name :"):
                        data["modifier_concept"]["name"] = line.split(": ")[1].strip()
                    elif line.startswith("Modifier Concept Count :"):
                        data["modifier_concept"]["count"] = int(line.split(": ")[1].strip())
                    elif line.startswith("#Head Rigid Properties"):
                        current_section = "head_rigid_properties"
                    elif line.startswith("#Mofiefier Rigid Properties"):
                        current_section = "modifier_rigid_properties"

                elif current_section == "head_rigid_properties":
                    if line.startswith("head,"):
                        parts = line.split(", ")
                        if current_column not in data["head_concept"]["rigid_properties"]:
                            data["head_concept"]["rigid_properties"][current_column] = []
                        data["head_concept"]["rigid_properties"][current_column].append(f'head, {parts[1]}')
                elif current_section == "modifier_rigid_properties":
                    if line.startswith("modifier, "):
                        parts = line.split(", ")
                        if current_column not in data["modifier_concept"]["rigid_properties"]:
                            data["modifier_concept"]["rigid_properties"][current_column] = []
                        data["modifier_concept"]["rigid_properties"][current_column].append(f'modifier, {parts[1]}')
                elif current_section == "modifier_typical_properties":
                    if line.startswith("T(modifier), "):
                        parts = line.split(", ")
                        prop = Property(parts[1], float(parts[2]), current_column)
                        if current_column not in data["modifier_concept"]["typical_properties"]:
                            data["modifier_concept"]["typical_properties"][current_column] = []
                        data["modifier_concept"]["typical_properties"][current_column].append(prop.to_dictWithoutCoulmn())
                elif current_section == "head_typical_properties":
                    if line.startswith("T(head), "):
                        parts = line.split(", ")
                        prop = Property(parts[1], float(parts[2]), current_column)
                        if current_column not in data["head_concept"]["typical_properties"]:
                            data["head_concept"]["typical_properties"][current_column] = []
                        data["head_concept"]["typical_properties"][current_column].append(prop.to_dictWithoutCoulmn())
        return data

if __name__ == '__main__':
    # Example Usage
    file_path = "Cocos_prototype/Apple_Chromebook.txt"
    cocos_data = readCocosFile(file_path)
    file_pat = "cocos_data.json"

    # Write JSON data to a file with indentation
    with open(file_pat, 'w') as file:
        json.dump(cocos_data, file, indent=4)

    print(f"Data successfully written to {file_pat}")