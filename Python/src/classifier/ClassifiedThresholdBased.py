import logging
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Union
from dataclasses import dataclass
import pandas as pd
import numpy as np
from tqdm import tqdm
from src.classifier.ScoreClassifier import ScoreClassifier
from src.cocos.CocosReader import read_cocos_with_scene, logger


@dataclass
class ClassificationResult:
    """data class to store classification results."""
    name: str
    df: Optional[pd.DataFrame]
    error: Optional[str] = None


@dataclass
class ProcessingStats:
    """data class to track processing statistics."""
    total_files: int = 0
    successful_files: int = 0
    failed_files: int = 0
    inconsistent_files: List[str] = None

    def __post_init__(self):
        if self.inconsistent_files is None:
            self.inconsistent_files = []


class LaptopClassifier:
    """
    Enhanced laptop classifier with hardware capability index (HCI) ranking adjustments.
    """

    # Constants for better maintainability
    CREATIVE_GPU_KEYWORDS = [
        'Radeon Pro', 'Intel Arc', 'RTX', 'RX', 'GTX'
    ]

    CREATIVE_CPU_KEYWORDS = [
        'i7', 'i9', 'H', 'HX', 'HK', 'Ryzen 7', 'Ryzen 9', 'r5', 'r9', 'r7'
    ]

    SUPPORTED_FILE_FORMATS = {'.parquet', '.csv'}
    APPLE_M_SERIES_YEAR_THRESHOLD = 2020

    def __init__(self, config: ScoreClassifier):
        """
        Initialize the classifier with configuration.

        Args:
            config: ScoreClassifier configuration object
        """
        self.config = config
        self.logger = logging.getLogger(__name__)

    def _load_laptop_data(self, laptop_path: Union[str, Path, pd.DataFrame]) -> pd.DataFrame:
        """
        Load laptop data from file with format detection or copy existing DataFrame.
        """
        if isinstance(laptop_path, pd.DataFrame):
            return laptop_path.copy()

        laptop_path = Path(laptop_path)

        if not laptop_path.exists():
            raise FileNotFoundError(f"Laptop data file not found: {laptop_path}")

        if laptop_path.suffix not in self.SUPPORTED_FILE_FORMATS:
            raise ValueError(
                f"Unsupported file format: {laptop_path.suffix}. "
                f"Supported formats: {', '.join(self.SUPPORTED_FILE_FORMATS)}"
            )

        try:
            if laptop_path.suffix == '.parquet':
                return pd.read_parquet(laptop_path)
            else:  # .csv
                return pd.read_csv(laptop_path)
        except Exception as e:
            raise IOError(f"Error loading file {laptop_path}: {e}")

    def _initialize_scores(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Initialize score columns in DataFrame.
        """
        df = df.copy()
        df['head_score'] = 0.0
        df['modifier_score'] = 0.0
        return df

    def _create_property_mask(self, df: pd.DataFrame, prop_type: str, prop: str) -> pd.Series:
        """
        Create a boolean mask for property matching with optimized logic.
        """
        if prop_type not in df.columns:
            return pd.Series([False] * len(df), index=df.index)

        # Remove leading '-' and normalize
        clean_prop = prop.lstrip('-').strip()

        # Handle numeric properties
        if prop_type in ['RAM', 'ScreenSize']:
            try:
                prop_value = float(clean_prop)
                return df[prop_type] == prop_value
            except (ValueError, TypeError):
                return pd.Series([False] * len(df), index=df.index)

        # Handle string properties with different matching strategies
        if prop_type in ['CPU', 'GPU', 'Storage', 'OS']:
            col_name = f"{prop_type}_raw" if f"{prop_type}_raw" in df.columns else prop_type
            return df[col_name].astype(str).str.contains(
                clean_prop, na=False, case=False, regex=False
            )
        else:
            return (
                    df[prop_type].astype(str).str.strip().str.lower() ==
                    clean_prop.lower()
            )

    def _update_scores_vectorized(self, df: pd.DataFrame, prop_type: str,
                                  properties: List[Union[str, Dict]], score_value: float,
                                  score_type: str, is_rigid: bool) -> None:
        """
        Update scores using vectorized operations for better performance.
        """
        if prop_type not in df.columns:
            return

        column_score_col = f'column_score_{prop_type}'
        if column_score_col not in df.columns:
            df[column_score_col] = 0.0

        for prop in properties:
            attribute = prop['attribute'] if isinstance(prop, dict) else prop
            mask = self._create_property_mask(df, prop_type, attribute)

            if is_rigid and attribute.startswith('-'):
                mask = ~mask

            if is_rigid:
                penalty_mask = (~mask) & df[prop_type].notna() & (df[prop_type] != 'Unknown')
                df.loc[penalty_mask, ['head_score', 'modifier_score']] = -1000

            if not attribute.startswith('-'):
                prob_val = float(prop.get('prob', 1.0)) if isinstance(prop, dict) else 1.0
                actual_score = score_value * prob_val
                
                score_mask = mask & (df[column_score_col] < self.config.MAX_SCORE_FOR_COLUMN)
                df.loc[score_mask, score_type] += actual_score
                df.loc[score_mask, column_score_col] += actual_score

    def _process_all_properties(self, df: pd.DataFrame, cocos_data: Dict) -> None:
        """
        Process all properties from cocos data using vectorized operations.
        """
        property_configs = [
            ('typical', cocos_data['head_concept'].get('typical_properties', {}),
             self.config.HEAD_TYPICAL_WEIGHT, 'head_score', False),
            ('rigid', cocos_data['head_concept'].get('rigid_properties', {}),
             self.config.HEAD_RIGID_WEIGHT, 'head_score', True),
        ]
        
        if 'modifier_concept' in cocos_data and cocos_data['modifier_concept']:
            property_configs.extend([
                ('typical', cocos_data['modifier_concept'].get('typical_properties', {}),
                 self.config.MODIFIER_TYPICAL_WEIGHT, 'modifier_score', False),
                ('rigid', cocos_data['modifier_concept'].get('rigid_properties', {}),
                 self.config.MODIFIER_RIGID_WEIGHT, 'modifier_score', True),
            ])

        for _, properties, score_value, score_type, is_rigid in property_configs:
            for prop_type, props in properties.items():
                self._update_scores_vectorized(
                    df, prop_type, props, score_value, score_type, is_rigid
                )

    def _apply_creative_filter(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Apply creative laptop filter.
        """
        is_apple_m = (
                df['CPU'].str.contains('M', case=False, na=False) &
                df['Brand'].str.contains('Apple', case=False, na=False) &
                (df['Year'] >= self.APPLE_M_SERIES_YEAR_THRESHOLD)
        )

        cpu_pattern = '|'.join(self.CREATIVE_CPU_KEYWORDS)
        is_creative_cpu = df['CPU'].str.contains(
            cpu_pattern, case=False, na=False, regex=True
        )

        gpu_pattern = '|'.join(self.CREATIVE_GPU_KEYWORDS)
        is_creative_gpu = df['GPU'].str.contains(
            gpu_pattern, case=False, na=False, regex=True
        )

        creative_mask = is_apple_m | (is_creative_cpu & is_creative_gpu)
        return df[creative_mask]

    def _calculate_hardware_boost(self, df: pd.DataFrame, category_name: str) -> pd.Series:
        """
        Calculate a category-specific hardware capability boost (0.0 to 1.0)
        to refine the recommendation ranking.
        """
        category_name = category_name.lower()
        
        ram = pd.to_numeric(df['RAM'], errors='coerce').fillna(8).astype(float)
        price = pd.to_numeric(df['Price'], errors='coerce').fillna(1000).astype(float)
        screen = pd.to_numeric(df['ScreenSize'], errors='coerce').fillna(15.6).astype(float)
        weight = pd.to_numeric(df['ItemWeightKg'], errors='coerce').fillna(2.0).astype(float)
        year = pd.to_numeric(df['Year'], errors='coerce').fillna(2020).astype(int)
        dedicated = df['DedicatedGPU'].fillna(False).astype(bool)
        
        cpu = df['CPU'].fillna('').astype(str).str.lower()
        gpu = df['GPU'].fillna('').astype(str).str.lower()
        
        # Initialize hardware capability index
        hci = pd.Series(0.0, index=df.index)
        
        # 1. CPU Capability Tiers (max 3 points)
        cpu_t5 = cpu.str.contains('i9|ryzen-9|r9|iu9|m3-max|m2-max|m1-max|threadripper|xeon', na=False)
        cpu_t4 = cpu.str.contains('i7|ryzen-7|r7|iu7|m3-pro|m2-pro|m1-pro', na=False)
        cpu_t3 = cpu.str.contains('i5|ryzen-5|r5|iu5|m3|m2|m1', na=False)
        cpu_t2 = cpu.str.contains('i3|ryzen-3|r3|iu3', na=False)
        
        cpu_score = np.where(cpu_t5, 3.0, np.where(cpu_t4, 2.5, np.where(cpu_t3, 2.0, np.where(cpu_t2, 1.0, 0.5))))
        
        # Apply CPU Generation Penalties (for older generations)
        # Intel pre-10th gen Core
        intel_gen9_8 = cpu.str.contains(r'i[3579]-[89]\d{3}', na=False)
        intel_gen7_6 = cpu.str.contains(r'i[3579]-[67]\d{3}', na=False)
        intel_gen_older = cpu.str.contains(r'i[3579]-[2345]\d{3}|i[3579]-\d{3}\b', na=False)
        
        # Ryzen pre-4000 series
        ryzen_old = cpu.str.contains(r'ryzen-[3579]-[123]\d{3}|r[3579]-[123]\d{3}|ryzen\s*[3579]\s*[123]\d{3}', na=False)
        
        cpu_penalty = np.where(intel_gen_older, -1.0,
                               np.where(intel_gen7_6, -0.7,
                                        np.where(intel_gen9_8, -0.4,
                                                 np.where(ryzen_old, -0.6, 0.0))))
        
        cpu_score = np.maximum(0.2, cpu_score + cpu_penalty)
        hci += cpu_score
        
        # 2. RAM Capability Tiers (max 2 points)
        hci += np.where(ram >= 64, 2.0, np.where(ram >= 32, 1.8, np.where(ram >= 16, 1.5, np.where(ram >= 8, 1.0, 0.5))))
        
        # 3. GPU Capability Tiers (max 3 points)
        gpu_high = gpu.str.contains('rtx-4090|rtx-4080|rtx-3080|rtx-4070|rtx-3070', na=False)
        gpu_mid = gpu.str.contains('rtx-4060|rtx-3060|rtx-4050|rtx-3050|rtx-2060|gtx-1660', na=False)
        gpu_entry = gpu.str.contains('gtx-1650|gtx-1050|mx-', na=False)
        
        gpu_score = np.where(gpu_high, 3.0, np.where(gpu_mid, 2.2, np.where(gpu_entry, 1.5, 0.5)))
        
        # Apply GPU Generation Penalties
        # RTX 20-series
        gpu_rtx20 = gpu.str.contains('rtx-20', na=False)
        # GTX 16-series
        gpu_gtx16 = gpu.str.contains('gtx-16', na=False)
        # GTX 10-series
        gpu_gtx10 = gpu.str.contains('gtx-10', na=False)
        # GTX 9-series and older
        gpu_gtx_older = gpu.str.contains('gtx-9|gtx-8|gtx-7|gtx-6|geforce-9|geforce-8|geforce-7', na=False)
        
        gpu_penalty = np.where(gpu_gtx_older, -1.0,
                               np.where(gpu_gtx10, -0.7,
                                        np.where(gpu_gtx16, -0.4,
                                                 np.where(gpu_rtx20, -0.2, 0.0))))
        
        gpu_score = np.maximum(0.2, gpu_score + gpu_penalty)
        gpu_score = np.where(dedicated, gpu_score, 0.8)  # Integrated GPUs capped at 0.8 points
        hci += gpu_score
        
        # 4. Storage Capability Tiers (max 2 points)
        storage = df['Storage'].fillna('').astype(str).str.lower()
        storage_high = storage.str.contains('2tb|4tb|512gb\\+1tb|256gb\\+1tb', na=False)
        storage_mid = storage.str.contains('1tb|512gb', na=False)
        hci += np.where(storage_high, 2.0, np.where(storage_mid, 1.5, 0.8))
        
        # Category specific adjustments
        if "gaming" in category_name or "workstation" in category_name:
            category_score = hci.copy()
            category_score += np.where(dedicated, 2.0, -3.0)  # Heavy penalty for integrated graphics in high perf
            category_score += np.where(year >= 2023, 1.0, np.where(year >= 2021, 0.5, 0.0))
            return np.maximum(0.0, (category_score + 3.0) / 16.0)
            
        elif "creative" in category_name:
            category_score = hci.copy()
            res = df['Resolution'].fillna('').astype(str)
            is_high_res = res.str.contains('3840|4k|3200|3000|2880|2560', na=False)
            category_score += np.where(is_high_res, 1.5, 0.5)
            is_apple_m = cpu.str.contains('m1|m2|m3|m4', na=False) & df['Brand'].str.contains('Apple', case=False, na=False)
            category_score += np.where(dedicated | is_apple_m, 1.5, 0.0)
            return np.maximum(0.0, category_score / 15.0)
            
        elif "travel" in category_name:
            travel_score = pd.Series(5.0, index=df.index)
            travel_score += np.where(weight <= 1.1, 3.0, np.where(weight <= 1.4, 2.2, np.where(weight <= 1.6, 1.2, 0.2)))
            travel_score += np.where(screen <= 13.5, 2.0, np.where(screen <= 14.5, 1.5, np.where(screen <= 15.5, 0.8, 0.2)))
            travel_score += np.where(~dedicated, 1.5, 0.0)
            is_efficient_cpu = cpu.str.contains('u-series|p-series|m1|m2|m3|snapdragon|celeron|pentium', na=False)
            travel_score += np.where(is_efficient_cpu, 1.5, 0.5)
            return np.maximum(0.0, travel_score / 13.0)
            
        elif "education" in category_name or "everyday" in category_name:
            value_score = pd.Series(5.0, index=df.index)
            value_score += np.where(price <= 400, 3.0, np.where(price <= 700, 2.0, np.where(price <= 1000, 1.0, 0.1)))
            value_score += np.where((ram >= 8) & (ram <= 16), 2.0, 0.8)
            value_score += np.where(weight <= 1.8, 2.0, 0.8)
            return np.maximum(0.0, value_score / 12.0)
            
        else:  # office, professional, business
            office_score = hci.copy()
            office_score += np.where(ram >= 16, 2.0, 0.5)
            office_score += np.where(storage.str.contains('ssd', na=False), 1.5, 0.5)
            office_score += np.where(price.between(500, 1200), 1.5, 0.5)
            return np.maximum(0.0, office_score / 15.0)

    def _calculate_final_scores(self, df: pd.DataFrame, cocos_data: Dict, name: str) -> None:
        """
        Calculate final scores and classifications using a hybrid logical + capability scorer.
        """
        # Clean up temporary column score columns
        score_columns = [col for col in df.columns if col.startswith('column_score_')]
        df.drop(columns=score_columns, inplace=True, errors='ignore')

        # Round and calculate total logical score
        df['head_score'] = df['head_score'].round(2)
        df['modifier_score'] = df['modifier_score'].round(2)
        df['total_score'] = (df['head_score'] + df['modifier_score']).round(2)

        # Calculate max possible score dynamically
        head_cols = set(list(cocos_data['head_concept'].get('typical_properties', {}).keys()) +
                        list(cocos_data['head_concept'].get('rigid_properties', {}).keys()))
        
        mod_cols = set()
        has_modifier = 'modifier_concept' in cocos_data and cocos_data['modifier_concept']
        if has_modifier:
            mod_cols = set(list(cocos_data['modifier_concept'].get('typical_properties', {}).keys()) +
                           list(cocos_data['modifier_concept'].get('rigid_properties', {}).keys()))
        
        max_possible_score = (len(head_cols) + len(mod_cols)) * self.config.MAX_SCORE_FOR_COLUMN
        
        # Dynamic threshold scaling
        thresh = self.config.CLASSIFICATION_THRESHOLD
        if not has_modifier:
            thresh = thresh / 2.0

        if max_possible_score <= thresh:
            max_possible_score = thresh + 1.0

        # Piecewise linear normalization of logical matching score
        logical_score = np.where(
            df['total_score'] >= thresh,
            (70.0 + ((df['total_score'] - thresh) / (max_possible_score - thresh)) * 30.0),
            ((df['total_score'] / thresh) * 70.0)
        )
        logical_score = np.maximum(0.0, np.minimum(100.0, logical_score))

        # Calculate hardware capability index (HCI) boost
        category_name = cocos_data.get('title', name)
        hardware_boost = self._calculate_hardware_boost(df, category_name)

        # Blend logical matching (85%) with specs benchmark capability index (15%)
        df['Score'] = (logical_score * 0.85 + (hardware_boost * 100.0) * 0.15).round(2)
        df['Score'] = np.maximum(0, np.minimum(100.0, df['Score'])).round(2)

    def _classify_rows(self, df: pd.DataFrame, name: str, cocos_data: Dict) -> None:
        """
        Classify rows based on scoring with improved logic.
        """
        has_modifier = 'modifier_concept' in cocos_data and cocos_data['modifier_concept']
        
        scorePercentageHead = 0.5
        scorePercentageModifier = 0.4

        # Dynamic threshold scaling
        thresh = self.config.CLASSIFICATION_THRESHOLD
        if not has_modifier:
            thresh = thresh / 2.0

        if has_modifier:
            balanced_mask = (
                    (df['total_score'] > thresh) &
                    (df['head_score'] >= scorePercentageHead * df['total_score']) &
                    (df['modifier_score'] >= scorePercentageModifier * df['total_score'])
            )
        else:
            balanced_mask = df['total_score'] > thresh

        if name == "Creative_Everyday" or name == "Creative_Education":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('creative', case=False, na=False) , name, 'not classified')
        elif name == "Gaming_Everyday" or name == "Gaming_Education":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('gaming', case=False, na=False) , name, 'not classified')
        elif name == "Everyday_Gaming":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('everyday', case=False, na=False) & df['MultiCategories'].str.contains('gaming', case=False, na=False) , name, 'not classified')
        elif name == "Everyday_Creative":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('everyday', case=False, na=False) & (df['Score'] >= 70) , name, 'not classified')
        elif name in ["Creative_Gaming", "Gaming_Creative"]:
            df['Classification'] = np.where(
                df['MultiCategories'].str.contains('gaming', case=False, na=False) &
                df['MultiCategories'].str.contains('creative', case=False, na=False),
                name, 'not classified'
            )
        else:
            df['Classification'] = np.where(balanced_mask, name, 'not classified')

    def classify_single(self, cocos_path: Union[str, Path], name: str,
                        laptop_path: Union[str, Path, pd.DataFrame]) -> ClassificationResult:
        """
        Classify a single cocos file with hybrid logical + capability scoring.
        """
        try:
            # Load data
            df = self._load_laptop_data(laptop_path)
            df = self._initialize_scores(df)

            # Load cocos data
            cocos_data = read_cocos_with_scene(str(cocos_path))
            if cocos_data is None:
                # Try raw prototype conversion fallback for single category searches
                try:
                    import json
                    with open(cocos_path, 'r', encoding='utf-8') as f:
                        raw_data = json.load(f)
                    
                    category_key = name if name in raw_data else list(raw_data.keys())[0]
                    concept_data = raw_data[category_key]
                    
                    rigid_props = {}
                    typical_props = {}
                    for column, col_props in concept_data.items():
                        for attribute, score in col_props.items():
                            if float(score) >= 1.0:
                                rigid_props.setdefault(column, []).append(attribute)
                            else:
                                typical_props.setdefault(column, []).append({
                                    "attribute": attribute,
                                    "prob": float(score),
                                    "column": column
                                })
                    
                    cocos_data = {
                        "title": name,
                        "head_concept": {
                            "name": name,
                            "count": 1,
                            "rigid_properties": rigid_props,
                            "typical_properties": typical_props
                        }
                    }
                except Exception as parse_err:
                    return ClassificationResult(name, None, f"Failed to load cocos/prototype data: {parse_err}")

            # Process properties
            self._process_all_properties(df, cocos_data)

            # Apply specialized filters
            if "creative" in name.lower():
                df = self._apply_creative_filter(df)

            # Calculate final scores and classify
            self._calculate_final_scores(df, cocos_data, name)
            self._classify_rows(df, name, cocos_data)

            # Filter to only classified results
            classified_df = df[df['Classification'] == name].copy()
            if not classified_df.empty:
                classified_df.drop(columns=['Length','Width','Height','ItemWeight','MultiCategories'], inplace=True, errors='ignore')
                
                # Sort recommendations by Score (desc), Price (asc, with 0.00 at the end), and Year (desc)
                classified_df['Price_is_zero'] = (classified_df['Price'] == 0.0).astype(int)
                classified_df.sort_values(
                    by=['Score', 'Price_is_zero', 'Price', 'Year'],
                    ascending=[False, True, True, False],
                    inplace=True
                )
                classified_df.drop(columns=['Price_is_zero'], inplace=True, errors='ignore')
                
            return ClassificationResult(name, classified_df if not classified_df.empty else None)

        except Exception as e:
            self.logger.error(f"Error classifying {cocos_path}: {e}")
            return ClassificationResult(name, None, str(e))

    def classify_batch(self, prototype_dir: Union[str, Path], laptop_path: Union[str, Path],
                       balanced: bool = True, max_workers: int = None) -> Tuple[pd.DataFrame, ProcessingStats]:
        """
        Classify all cocos files in a directory.
        """
        prototype_dir = Path(prototype_dir)

        if not prototype_dir.is_dir():
            raise ValueError(f"Invalid directory: {prototype_dir}")

        cocos_files = list(prototype_dir.glob("*.txt"))
        stats = ProcessingStats(total_files=len(cocos_files))

        self.logger.info(f"Found {len(cocos_files)} cocos files in {prototype_dir}")
        self.logger.info(f"Using {'balanced' if balanced else 'unbalanced'} classification")

        all_results = []

        with tqdm(cocos_files, desc="Processing files", unit="file") as pbar:
            for cocos_file in pbar:
                name = cocos_file.stem
                result = self.classify_single(cocos_file, name, laptop_path)

                if result.error:
                    stats.failed_files += 1
                    stats.inconsistent_files.append(str(cocos_file))
                    self.logger.warning(f"Failed to process {cocos_file}: {result.error}")
                elif result.df is not None:
                    all_results.append(result.df)
                    stats.successful_files += 1
                else:
                    stats.failed_files += 1

        if all_results:
            combined_df = pd.concat(all_results, ignore_index=True)
        else:
            combined_df = pd.DataFrame()

        self.logger.info(f"Processing complete: {stats.successful_files}/{stats.total_files} successful")
        if stats.inconsistent_files:
            self.logger.warning(f"Inconsistent files: {stats.inconsistent_files}")

        return combined_df, stats

    def save_results(self, df: pd.DataFrame, output_path: Union[str, Path],
                     create_dirs: bool = True) -> None:
        """
        Save classification results to file.
        """
        output_path = Path(output_path)

        if create_dirs:
            output_path.parent.mkdir(parents=True, exist_ok=True)

        try:
            if output_path.suffix == '.parquet':
                df.to_parquet(output_path, index=False)
            elif output_path.suffix == '.csv':
                df.to_csv(output_path, index=False)
            else:
                raise ValueError(f"Unsupported output format: {output_path.suffix}")

            self.logger.info(f"Results saved to {output_path}")
        except Exception as e:
            self.logger.error(f"Error saving results to {output_path}: {e}")
            raise


def main():
    """Main function for standalone testing."""
    prototype_dir = Path("../../../data/cocos")
    laptop_data_path = Path("../../../data/LaptopDataCleanedCategory.parquet")
    output_dir = Path("../../data/ClassificationAnalysis")

    config = ScoreClassifier()
    classifier = LaptopClassifier(config)

    try:
        results_df, stats = classifier.classify_batch(
            prototype_dir, laptop_data_path, balanced=True
        )

        if not results_df.empty:
            output_file = output_dir / "ClassifiedBalancedThresholdBased.parquet"
            classifier.save_results(results_df, output_file)
        else:
            logger.warning("No classification results to save")

        print(f"\nProcessing Summary:")
        print(f"Total files: {stats.total_files}")
        print(f"Successfully processed: {stats.successful_files}")
        print(f"Failed: {stats.failed_files}")

        if stats.inconsistent_files:
            print(f"\nInconsistent files:")
            for file in stats.inconsistent_files:
                print(f"  {file}")

    except Exception as e:
        logger.error(f"Classification failed: {e}")
        raise


if __name__ == '__main__':
    main()