import os

import pandas as pd
from tqdm import tqdm

from src.classifier.ScoreClassifier import ScoreClassifier
from src.cocos.CocosReader import read_cocos_with_scene, logger

notConsistent = []
filetoremove = []


def read_cocos_data(file_path):
    """
    Reads COCOS data from the given file path.

    Args:
        file_path (str): The path to the COCOS data file.

    Returns:
        dict: The COCOS data.
    """
    return read_cocos_with_scene(file_path)


def update_score(df, prop_type, prop, score, is_rigid, score_type):
    """
    Updates the score in the DataFrame based on the given properties.

    Args:
        df (pd.DataFrame): The DataFrame to update.
        prop_type (str): The type of property.
        prop (str): The property to check.
        score (float): The score to add.
        is_rigid (bool): Whether the property is rigid.
        score_type (str): The type of score to update.
    """
    if f'column_score_{prop_type}' not in df.columns:
        df[f'column_score_{prop_type}'] = 0.0
    if prop_type == 'CPU' or prop_type == 'GPU' or prop_type == 'DiskCapacity' or prop_type == 'OS':
        mask = df[prop_type].astype(str).str.contains(prop.lstrip('-'), na=False, case=False)
    else:
        prop_value = prop.lstrip('-').strip().lower()  # Rimuove il segno '-' iniziale, spazi e ignora il case
        mask = df[prop_type].astype(str).str.strip().str.lower() == prop_value

    if prop_type == 'RAM' or prop_type == 'ScreenSize':
        prop_value = float(prop.lstrip('-'))
        mask = (df[prop_type] == prop_value)

    if is_rigid and prop.startswith('-'):
        mask = ~mask

    if is_rigid:
        df.loc[(~mask) & (df[prop_type] != 'Unknown'), ['head_score', 'modifier_score']] = -1000
    # if the prop is negative we do not add a score
    if not prop.startswith('-'):
        mask &= df[f'column_score_{prop_type}'] < ScoreClassifier.MAX_SCORE_FOR_COLUMN
        df.loc[mask, [score_type, f'column_score_{prop_type}']] += score


def process_properties(df, property_type, properties, score_value, score_type):
    """
    Processes the properties and updates the scores in the DataFrame.

    Args:
        df (pd.DataFrame): The DataFrame to update.
        property_type (str): The type of property ('typical' or 'rigid').
        properties (dict): The properties to process.
        score_value (float): The score value to add.
        score_type (str): The type of score to update.
    """
    is_rigid = property_type == 'rigid'
    for prop_type, props in properties.items():
        if prop_type not in df.columns:
            continue
        for prop in props:
            attribute = prop['attribute'] if isinstance(prop, dict) else prop
            update_score(df, prop_type, attribute, score_value, is_rigid, score_type)


def classify_row(row, name, config):
    if row['total_score'] > config.CLASSIFICATION_THRESHOLD:
        if (row['head_score'] >= 0.5 * row['total_score'] and row['modifier_score'] >= 0.4 * row['total_score']) and \
                row['total_score'] >= config.CLASSIFICATION_THRESHOLD:
            return name
    return 'not classified'


def apply_creative_filter(df):
    """
    Applica il filtro speciale per laptop creativi:
    - Apple M-series (dal 2020) possono avere GPU integrata.
    - Tutti gli altri devono avere una GPU dedicata (match keyword).
    """
    creative_gpu_keywords = [
        'Radeon Pro', 'Intel Arc',
        'RTX',
        'RX',
        'GTX',
    ]
    is_apple_m = (
        df['CPU'].str.contains('M', case=False, na=False) &
        df['Brand'].str.contains('Apple', case=False, na=False) &
        (df['Year'] >= 2020)
    )
    is_creative_cpu = df['CPU'].str.contains('i7|i9|H|HX|HK|Ryzen 7|Ryzen 9|r5|r9|r7', case=False, na=False)
    is_creative_gpu = df['GPU'].str.contains('|'.join(creative_gpu_keywords), case=False, na=False)
    mask = is_apple_m | (is_creative_cpu & is_creative_gpu)
    return df[mask]


def classify(file_path, name, config, balanced, laptoppath):
    """
    Classifies the data based on the given file path and name.

    Args:
        file_path (str): The path to the data file.
        name (str): The name for classification.
        balanced (bool): Whether to use balanced classification.
        config (ScoreClassifier): The configuration for scoring.
        laptoppath (str): The path to the laptop data.
    Returns:
        pd.DataFrame: The classified DataFrame.
    """
    df = None
    if laptoppath.endswith('.parquet'):
        df = pd.read_parquet(laptoppath)
    elif laptoppath.endswith('.csv'):
        df = pd.read_csv(laptoppath)
    else:
        logger.warning(f"Formato file non supportato: {laptoppath}. Solo .parquet e .csv sono supportati.")

    df['head_score'] = 0.0
    df['modifier_score'] = 0.0
    cocos_data = read_cocos_with_scene(file_path)
    if cocos_data is None:
        notConsistent.append(file_path)
        return None
    process_properties(df, 'typical', cocos_data['head_concept']['typical_properties'], config.HEAD_TYPICAL_WEIGHT,
                       'head_score')
    process_properties(df, 'typical', cocos_data['modifier_concept']['typical_properties'],
                       config.MODIFIER_TYPICAL_WEIGHT, 'modifier_score')
    process_properties(df, 'rigid', cocos_data['head_concept']['rigid_properties'], config.HEAD_RIGID_WEIGHT,
                       'head_score')
    process_properties(df, 'rigid', cocos_data['modifier_concept']['rigid_properties'], config.MODIFIER_TYPICAL_WEIGHT,
                       'modifier_score')
    df.drop(columns=[col for col in df.columns if 'column_score_' in col], inplace=True)
    df['head_score'] = df['head_score'].round(2)
    df['modifier_score'] = df['modifier_score'].round(2)
    df['total_score'] = (df['head_score'] + df['modifier_score']).round(2)
    df['score'] = df['total_score'].apply(lambda x: 1.0 if x > 2.4 else x / 2.4)
    df['score'] = df['score'].round(2) * 100
    df.loc[df['score'] < 0, 'score'] = 0

    # --- FILTRO MODULARE PER CREATIVE ---
    if "creative" in name.lower():
        df = apply_creative_filter(df)
    # --- FINE FILTRO MODULARE ---

    if balanced:
        df['Classification'] = df.apply(
            lambda row: classify_row(row, name, config), axis=1)
    else:
        df['Classification'] = df.apply(
            lambda row: name if row['head_score'] >= config.CLASSIFICATION_HEAD_THRESHOLD and row[
                'modifier_score'] >= config.CLASSIFICATION_MODIFIER_THRESHOLD else 'not classified', axis=1)
    return df


def save_and_report(df, name, output_dir):
    """
    Saves the classified DataFrame and reports the results.

    Args:
        df (pd.DataFrame): The classified DataFrame.
        name (str): The name for classification.
        output_dir (str): The output directory.
    """
    if df is None:
        return
    output_path = f"{output_dir}/{name}.parquet"

    if not os.path.exists(output_dir):
        os.makedirs(output_dir)

    classified = df[df['Classification'] == name]

    if len(classified) > 0:
        classified = classified.drop(columns='Classification')
        classified.to_parquet(output_path, index=False)
    else:
        if os.path.exists(output_path):
            filetoremove.append(output_path)
            os.remove(output_path)


def ClassifiedThresholdBased(prototype_dir, config, balanced):
    """
    Classifies all files in the given directory based on a threshold.

    Args:
        config:
        prototype_dir (str): The directory containing the data files.
        balanced (bool): Whether to use balanced classification.
    """
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return
    df_total = pd.DataFrame()

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.txt')]
    logger.info(f"Found {len(json_files)} TXT files in {prototype_dir}")
    logger.info(f"Processing files...")
    if balanced:
        logger.info("Balanced classification")
    else:
        logger.info("Unbalanced classification")
    for file in tqdm(json_files, desc="Processing files", unit="file"):
        name = os.path.basename(file).split('.')[0]
        df = classify(file, name, config, balanced, "../../Data/LaptopDataCleanedCategory.parquet")
        df_total = pd.concat([df_total, df], ignore_index=True)
    """
        if balanced:
            output_dir = "../../Data/ClassifiedBalancedThresholdBased"
        else:
            output_dir = "../../Data/ClassifiedThresholdBased"
        save_and_report(df, name, output_dir)
    """
    if os.path.exists("../../Data/ClassificationAnalysis/") is False:
        os.makedirs("../../Data/ClassificationAnalysis/")

    df_total = df_total[df_total['Classification'] != 'not classified']
    if balanced:
        df_total.to_parquet("../../Data/ClassificationAnalysis/ClassifiedBalancedThresholdBased.parquet",
                            index=False)
    else:
        df_total.to_parquet("../../Data/ClassificationAnalysis/ClassifiedThresholdBased.parquet", index=False)
    logger.info("Finished processing all files")
    print("Not consistent files:")
    for file in notConsistent:
        print(file)
    if len(notConsistent) > 0:
        print("Files removed:")
        for file in filetoremove:
            print(file)
    notConsistent.clear()
    filetoremove.clear()
    if balanced:
        logger.info("The results are saved in the folder 'ClassifiedBalancedThresholdBased'")
    else:
        logger.info("The results are saved in the folder 'ClassifiedThresholdBased'")


def ClassifiedThresholdBasedSingleData(cocos_path, balanced, laptop_path, config):
    """
    Classifies a single file based on a threshold.

    Args:
        laptop_path: The path to the laptop data.
        cocos_path (str): The path of the COCOS file.
        config (ScoreClassifier): The configuration for scoring.
        balanced (bool): Whether to use balanced classification.
    """
    name = os.path.basename(cocos_path).split('.')[0]
    df = classify(cocos_path, name, config, balanced, laptop_path)
    if df is None:
        return None
    df = df[df['Classification'] == name]
    return df


def main():
    """
    Main function to run the threshold-based classifier.
    """
    prototype_dir = '../../Data/COCOS'
    config = ScoreClassifier()
    ClassifiedThresholdBased(prototype_dir, config, balanced=True)


def test():
    df = ClassifiedThresholdBasedSingleData("../../Data/COCOS/Gaming_Convertible.txt", True,
                                            '../../Data/LaptopDataCleanedCategory.parquet', ScoreClassifier())

    df.to_parquet("../../Data/ClassificationAnalysis/ClassifiedBalanced.parquet", index=False)
    df = ClassifiedThresholdBasedSingleData("../../Data/COCOS/Gaming_Convertible.txt", False,
                                            '../../Data/LaptopDataCleanedCategory.parquet', ScoreClassifier())
    df.to_parquet("../../Data/ClassificationAnalysis/Classified.parquet", index=False)


if __name__ == '__main__':
    main()
