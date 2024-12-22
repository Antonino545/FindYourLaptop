import os
from dataclasses import dataclass
from typing import Dict, List

import pandas as pd
from tqdm import tqdm
import sys
import os

from src.Cocos.CocosReader import read_cocos_with_scene, logger

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

@dataclass
class ClassificationConfig:
    TYPICAL_HEAD_SCORE = 0.2
    TYPICAL_MODIFIER_SCORE = 0.1
    RIGID_PROPERTY_SCORE = 0.3
    RIGID_MODIFIER_SCORE = 0.2
    CLASSIFICATION_THRESHOLD = 1.5


class LaptopClassifier:
    def __init__(self, file_path: str, name: str):
        self.file_path = file_path
        self.name = name
        self.df = pd.read_csv("../../../Data/LaptopsForClassification.csv")
        self.df['Score'] = 0.0
        self.cocos_data = self._read_cocos_data()

    def _read_cocos_data(self) -> Dict:
        return read_cocos_with_scene(self.file_path)

    def _process_properties(self, property_type: str, properties: Dict[str, List], score_value: float) -> None:
        for prop_type, props in properties.items():
            if prop_type not in self.df.columns:
                continue

            for prop in props:
                if property_type == 'rigid':
                    self._update_rigid_score(prop_type, prop, score_value)
                else:
                    if isinstance(prop, dict):
                        self._update_typical_score(prop_type, prop['attribute'], score_value)

    def _update_typical_score(self, prop_type: str, attribute: str, score: float) -> None:
        mask = self.df[prop_type].astype(str).str.contains(str(attribute), na=False)
        self.df.loc[mask, 'Score'] += score

    def _update_rigid_score(self, prop_type: str, prop: str, score: float) -> None:
        prop = 'True' if prop == 'true' else prop
        mask = self.df[prop_type].astype(str).str.contains(str(prop), na=False)
        self.df.loc[~mask, 'Score'] = 0
        self.df.loc[mask, 'Score'] += score

    def classify(self) -> pd.DataFrame:
        config = ClassificationConfig()

        # Process typical properties
        self._process_properties('typical',
                                 self.cocos_data['head_concept']['typical_properties'],
                                 config.TYPICAL_HEAD_SCORE)
        self._process_properties('typical',
                                 self.cocos_data['modifier_concept']['typical_properties'],
                                 config.TYPICAL_MODIFIER_SCORE)

        # Process rigid properties
        self._process_properties('rigid',
                                 self.cocos_data['head_concept']['rigid_properties'],
                                 config.RIGID_PROPERTY_SCORE)
        self._process_properties('rigid',
                                 self.cocos_data['modifier_concept']['rigid_properties'],
                                 config.RIGID_MODIFIER_SCORE)

        self.df['Score'] = self.df['Score'].round(2)
        self.df['Classification'] = self.df['Score'].apply(
            lambda x: self.name if x > config.CLASSIFICATION_THRESHOLD else '')

        return self.df

    def save_and_report(self) -> None:
        output_dir = "../../../Data/Classified"
        output_path = f"{output_dir}/Classified_{self.name}.parquet"

        # Crea la cartella se non esiste
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)

        classified = self.df[self.df['Classification'] == self.name]
        head_category, modifier_category = self.name.split('_')
        nhead = len(classified[classified['Category'] == head_category])
        nmod = len(classified[classified['Category'] == modifier_category])
        tot = len(classified)
        metrics = {
            "\nProcessing file": self.file_path,
            "Total classified": tot,
            f"From {head_category}": nhead,
            f"From {modifier_category}": nmod,
            "From other categories": len(classified[
                                             (classified['Category'] != head_category) &
                                             (classified['Category'] != modifier_category)
                                             ])
        }
        if nhead > 10 and nmod > 10 and tot > 100:
            classifieddf = self.df[self.df['Classification'] == self.name]
            classifieddf.to_parquet(output_path, index=False)
        else:
            print("\nNo laptops classified for the ibrid category")
            return
        for metric, value in metrics.items():
            print(f"{metric}: {value}")

def process_Classifier(prototype_dir: str) -> None:
    """
    Processes all JSON files in a directory to create COCOS prototypes.

    Args:
        prototype_dir (str): The directory containing the JSON files.
    """
    if not os.path.isdir(prototype_dir):
        logger.error(f"Invalid directory: {prototype_dir}")
        return

    json_files = [os.path.join(prototype_dir, file) for file in os.listdir(prototype_dir) if file.endswith('.txt')]
    logger.info(f"Found {len(json_files)} TXT files in {prototype_dir}")

    for file in tqdm(json_files, desc="Processing files", unit="file"):
        name = os.path.basename(file).split('.')[0]
        classifier = LaptopClassifier(file, name)
        classifier.classify()
        classifier.save_and_report()
    print("Finished processing all files")
    print("The results are saved in the folder 'Classified'")

def main():
    process_Classifier('../../../Data/COCOS')


if __name__ == '__main__':
    main()
