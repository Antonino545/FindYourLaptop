import pandas as pd

from src.Cocos.CocosReader import read_cocos_with_scene


def classify(file_path, name):
    data = read_cocos_with_scene(file_path)
    # Load a smaller subset of the DataFrame for testing
    df = pd.read_csv("../Data/LaptopsForClassification.csv")
    df = df.head(100)
    df['Score'] = 0  # Initialize the Score column

    # Iterate through the typical properties in the data
    for prop_type, properties in data['head_concept']['typical_properties'].items():
        for prop in properties:
            if isinstance(prop, dict):  # Ensure prop is a dictionary
                if prop_type in df.columns:  # Ensure the column exists
                    for index, row in df.iterrows():
                        if prop['attribute'] in str(row[prop_type]):  # Convert to string for safe comparison
                            df.at[index, 'Score'] += 0.2  # Combine the score updates
    for prop_type, properties in data['modifier_concept']['typical_properties'].items():
        for prop in properties:
            if isinstance(prop, dict):
                if prop_type in df.columns:
                    for index, row in df.iterrows():
                        if prop['attribute'] in str(row[prop_type]):
                            df.at[index, 'Score'] += 0.1

    for prop_type, properties in data['head_concept']['rigid_properties'].items():
        for prop in properties:
            if prop_type in df.columns:
                for index, row in df.iterrows():
                    if prop == 'true':
                        prop = 'True'
                    if not prop in str(row[prop_type]):
                        df.at[index, 'Score'] = 0

    for prop_type, properties in data['modifier_concept']['rigid_properties'].items():
        for prop in properties:
            if prop_type in df.columns:
                for index, row in df.iterrows():
                    if not prop in str(row[prop_type]):
                        df.at[index, 'Score'] = 0

    # Round the score to two decimal places
    if 'Score' in df.columns:
        df['Score'] = df['Score'].apply(lambda x: round(x, 2))

    # Classify as 'Apple_Gaming' if the score is above 0.5
    df['Classification'] = df['Score'].apply(lambda x: name if x > 0.5 else '')

    # Save the updated DataFrame to a file or return it
    df.to_csv("../Results.csv", index=False)
    print("Classification completed and saved.")


if __name__ == '__main__':
    file_path = "../Data/COCOS/Gaming_Ultrabook.txt"
    classify(file_path, "Gaming_Ultrabook")
