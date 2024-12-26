import os

import pandas as pd
from tqdm import tqdm

from LaptopClassifier.src.Classifier.ScoreClassifier import ScoreClassifier
from LaptopClassifier.src.Cocos.CocosReader import read_cocos_with_scene, logger


def read_cocos_data(file_path):
    return read_cocos_with_scene(file_path)


def update_score(df, prop_type, prop, score, is_rigid, probabilation):
    config = ScoreClassifier()
    mask = df[prop_type].astype(str).str.contains(str(prop), na=False, case=False)
    if is_rigid:
        df.loc[~mask, 'Score'] = 0
    if probabilation >= 0.9:
        df.loc[mask, 'Score'] += config.HEAD_RIGID_WEIGHT
    else:
        df.loc[mask, 'Score'] += score


def process_properties(df, property_type, properties, score_value):
    is_rigid = property_type == 'rigid'
    for prop_type, props in properties.items():
        if prop_type not in df.columns:
            continue
        for prop in props:
            attribute = prop['attribute'] if isinstance(prop, dict) else prop
            if not is_rigid:
                probabilation = prop['prob'] if isinstance(prop, dict) else 0
            else:
                probabilation = 1
            update_score(df, prop_type, attribute, score_value, is_rigid, probabilation)


def classify(file_path, name):
    df = pd.read_parquet("../../../Data/LaptopDataCleanedCategory.parquet")
    df['Score'] = 0.0
    cocos_data = read_cocos_data(file_path)
    config = ScoreClassifier()

    process_properties(df, 'typical', cocos_data['head_concept']['typical_properties'], config.HEAD_TYPICAL_WEIGHT)
    process_properties(df, 'typical', cocos_data['modifier_concept']['typical_properties'],
                       config.MODIFIER_TYPICAL_WEIGHT)
    process_properties(df, 'rigid', cocos_data['head_concept']['rigid_properties'], config.HEAD_RIGID_WEIGHT)
    process_properties(df, 'rigid', cocos_data['modifier_concept']['rigid_properties'], config.MODIFIER_TYPICAL_WEIGHT)

    df['Score'] = df['Score'].round(2)
    df['Classification'] = df['Score'].apply(lambda x: name if x > config.CLASSIFICATION_THRESHOLD else '')

    return df


def save_and_report(df, name, file_path):
    output_dir = "../../../Data/ThresholdBasedClassifier"
    output_path = f"{output_dir}/{name}.parquet"

    if not os.path.exists(output_dir):
        os.makedirs(output_dir)

    classified = df[df['Classification'] == name]
    head_category, modifier_category = name.split('_')
    nhead = len(classified[classified['Category'] == head_category])
    nmod = len(classified[classified['Category'] == modifier_category])
    tot = len(classified)
    metrics = {
        "\nProcessing file": file_path,
        "Total classified": tot,
        f"From {head_category}": nhead,
        f"From {modifier_category}": nmod,
        "From other categories": len(
            classified[(classified['Category'] != head_category) & (classified['Category'] != modifier_category)])
    }
    if len(classified) > 0:
        classified.to_parquet(output_path, index=False)

    for metric, value in metrics.items():
        print(f"{metric}: {value}")


def TheasholdBasedClassifier(prototype_dir):
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.txt')]
    logger.info(f"Found {len(json_files)} TXT files in {prototype_dir}")

    for file in tqdm(json_files, desc="Processing files", unit="file"):
        name = os.path.basename(file).split('.')[0]
        df = classify(file, name)
        save_and_report(df, name, file)
    print("Finished processing all files")
    print("The results are saved in the folder 'ThresholdBasedClassifier'")


def main():
    prototype_dir = '../../../Data/COCOS'
    TheasholdBasedClassifier(prototype_dir)


if __name__ == '__main__':
    main()
