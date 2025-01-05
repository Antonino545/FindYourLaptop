import os
from typing import Dict, List

import numpy as np
import pandas as pd
from tqdm import tqdm

from LaptopClassifier.src.Classifier.ScoreClassifier import ScoreClassifier
from LaptopClassifier.src.Cocos.CocosReader import read_cocos_with_scene


def apply_typical_score(df: pd.DataFrame, property_column: str, attribute: str, score: float, category: str) -> None:
    """
    Apply score for typical properties that match the given attribute
    """
    mask = df[property_column].astype(str).str.contains(str(attribute), na=False)
    df.loc[mask, f'Score_{category}'] += score


def apply_rigid_score(df: pd.DataFrame, property_column: str, required_value: str, score: float, category: str) -> None:
    """
    Apply score for rigid properties, zeroing out scores for non-matching items
    """
    mask = df[property_column].astype(str).str.contains(str(required_value), na=False, case=False)
    if required_value.startswith('-'):
        mask = ~mask
    df.loc[~mask, f'Score_{category}'] = -1000
    df.loc[mask, f'Score_{category}'] += score


def process_property_scores(df: pd.DataFrame,
                            score_type: str,
                            properties: Dict[str, List],
                            weight: float,
                            category: str) -> None:
    """
    Process either typical or rigid properties and apply appropriate scores
    """
    for prop_column, props in properties.items():
        if prop_column not in df.columns:
            continue

        for prop in props:
            if score_type == 'rigid':
                apply_rigid_score(df, prop_column, prop, weight, category)
            else:
                if isinstance(prop, dict):
                    apply_typical_score(df, prop_column, prop['attribute'], weight, category)


def classify_laptop_by_scores(file_path: str, category: str, df: pd.DataFrame, config) -> None:
    """
    Classify laptops based on weighted scoring system for different properties
    """

    # Initialize score column
    if f'Score_{category}' not in df.columns:
        df[f'Score_{category}'] = 0.0

    # Load concept data
    cocos_data = read_cocos_with_scene(file_path)
    if cocos_data is None:
        return
    # Process typical properties for both head and modifier concepts
    process_property_scores(
        df, 'typical',
        cocos_data['head_concept']['typical_properties'],
        config.HEAD_TYPICAL_WEIGHT, category
    )
    process_property_scores(
        df, 'typical',
        cocos_data['modifier_concept']['typical_properties'],
        config.MODIFIER_TYPICAL_WEIGHT, category
    )

    # Process rigid properties for both head and modifier concepts
    process_property_scores(
        df, 'rigid',
        cocos_data['head_concept']['rigid_properties'],
        config.HEAD_RIGID_WEIGHT, category
    )
    process_property_scores(
        df, 'rigid',
        cocos_data['modifier_concept']['rigid_properties'],
        config.MODIFIER_RIGID_WEIGHT, category
    )

    # Round final scores
    df[f'Score_{category}'] = df[f'Score_{category}'].round(2)


def save_categorized_results(df: pd.DataFrame, output_dir: str = "../../../Data/ClassifiedHighScore"):
    """
    Save classification results, creating separate files for each category
    """
    os.makedirs(output_dir, exist_ok=True)

    # Determine final classification based on highest score
    score_columns = [col for col in df.columns if col.startswith('Score_')]

    df['Classification'] = np.where(
        df[score_columns].max(axis=1) >= ScoreClassifier.MODIFIER_TYPICAL_WEIGHT,
        df[score_columns].idxmax(axis=1).str.replace('Score_', ''),
        'not Classification'  # Assegna "not Classification" se la condizione non è soddisfatta
    )

    # Remove intermediate score columns
    df.to_parquet("../../../Data/ClassificationAnalysis/ClassifiedHighScore.parquet", index=False)
    categories = df['Classification'].unique()
    categoriesinthefolder = [f.replace('.parquet', '') for f in os.listdir(output_dir)]
    removeoldcategories = [f for f in categoriesinthefolder if f not in categories]
    for f in removeoldcategories:
        print(f"Removing old category file: {f}")
        os.remove(os.path.join(f'{output_dir}/{f}.parquet'))
    # Save separate files for each category
    for category in df['Classification'].unique():
        category_df = df[df['Classification'] == category]
        category_df = category_df.drop(columns='Classification')
        category_df.to_parquet(f"{output_dir}/{category}.parquet", index=False)


def run_high_score_classifier(data_path: str, config) -> None:
    """
    Main classification process that reads input data and processes all concept files
    """
    # Load dataset
    df = pd.read_parquet('../../../Data/LaptopDataCleanedCategory.parquet')

    # Process each concept file
    for file in tqdm(os.listdir(data_path), desc="Processing concept files"):
        if file.endswith('.txt'):
            concept_path = os.path.join(data_path, file)
            category_name = file.split('.')[0]
            classify_laptop_by_scores(concept_path, category_name, df, config)

    # Save results

    save_categorized_results(df)
    print("\nClassification complete")
    print("Results saved in the 'ClassifiedHighScore' folder")


def main():
    config = ScoreClassifier()

    run_high_score_classifier('../../../Data/COCOS', config)


if __name__ == '__main__':
    main()
