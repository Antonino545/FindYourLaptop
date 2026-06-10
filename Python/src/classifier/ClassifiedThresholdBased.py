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
    Enhanced laptop classifier with improved performance and maintainability.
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

    def _load_laptop_data(self, laptop_path: Union[str, Path]) -> pd.DataFrame:
        """
        Load laptop data from file with format detection.

        Args:
            laptop_path: Path to the laptop data file

        Returns:
            Loaded DataFrame

        Raises:
            ValueError: If file format is not supported
            FileNotFoundError: If file doesn't exist
        """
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

        Args:
            df: Input DataFrame

        Returns:
            DataFrame with initialized score columns
        """
        df = df.copy()
        df['head_score'] = 0.0
        df['modifier_score'] = 0.0
        return df

    def _create_property_mask(self, df: pd.DataFrame, prop_type: str, prop: str) -> pd.Series:
        """
        Create a boolean mask for property matching with optimized logic.

        Args:
            df: DataFrame to filter
            prop_type: Type of property (column name)
            prop: Property value to match

        Returns:
            Boolean mask series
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
        if prop_type in ['CPU', 'GPU', 'DiskCapacity', 'OS']:
            # Partial matching for these categories
            return df[prop_type].astype(str).str.contains(
                clean_prop, na=False, case=False, regex=False
            )
        else:
            # Exact matching for other properties
            return (
                    df[prop_type].astype(str).str.strip().str.lower() ==
                    clean_prop.lower()
            )

    def _update_scores_vectorized(self, df: pd.DataFrame, prop_type: str,
                                  properties: List[Union[str, Dict]], score_value: float,
                                  score_type: str, is_rigid: bool) -> None:
        """
        Update scores using vectorized operations for better performance.

        Args:
            df: DataFrame to update
            prop_type: Type of property
            properties: List of properties to process
            score_value: Score value to add
            score_type: Type of score ('head_score' or 'modifier_score')
            is_rigid: Whether properties are rigid
        """
        if prop_type not in df.columns:
            return

        # Initialize column score tracker if not exists
        column_score_col = f'column_score_{prop_type}'
        if column_score_col not in df.columns:
            df[column_score_col] = 0.0

        for prop in properties:
            attribute = prop['attribute'] if isinstance(prop, dict) else prop
            mask = self._create_property_mask(df, prop_type, attribute)

            # Handle rigid properties with negative attributes
            if is_rigid and attribute.startswith('-'):
                mask = ~mask

            # Apply rigid property penalties
            if is_rigid:
                penalty_mask = (~mask) & (df[prop_type] != 'Unknown')
                df.loc[penalty_mask, ['head_score', 'modifier_score']] = -1000

            # Add positive scores (skip negative attributes)
            if not attribute.startswith('-'):
                # Only update if column score is below maximum
                score_mask = mask & (df[column_score_col] < self.config.MAX_SCORE_FOR_COLUMN)
                df.loc[score_mask, [score_type, column_score_col]] += score_value

    def _process_all_properties(self, df: pd.DataFrame, cocos_data: Dict) -> None:
        """
        Process all properties from cocos data using vectorized operations.

        Args:
            df: DataFrame to update
            cocos_data: cocos data dictionary
        """
        property_configs = [
            ('typical', cocos_data['head_concept']['typical_properties'],
             self.config.HEAD_TYPICAL_WEIGHT, 'head_score', False),
            ('typical', cocos_data['modifier_concept']['typical_properties'],
             self.config.MODIFIER_TYPICAL_WEIGHT, 'modifier_score', False),
            ('rigid', cocos_data['head_concept']['rigid_properties'],
             self.config.HEAD_RIGID_WEIGHT, 'head_score', True),
            ('rigid', cocos_data['modifier_concept']['rigid_properties'],
             self.config.MODIFIER_TYPICAL_WEIGHT, 'modifier_score', True),
        ]

        for _, properties, score_value, score_type, is_rigid in property_configs:
            for prop_type, props in properties.items():
                self._update_scores_vectorized(
                    df, prop_type, props, score_value, score_type, is_rigid
                )

    def _apply_creative_filter(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Apply enhanced creative laptop filter with improved logic.

        Args:
            df: Input DataFrame

        Returns:
            Filtered DataFrame for creative laptops
        """
        # Apple M-series exception (from 2020 onwards)
        is_apple_m = (
                df['CPU'].str.contains('M', case=False, na=False) &
                df['Brand'].str.contains('Apple', case=False, na=False) &
                (df['Year'] >= self.APPLE_M_SERIES_YEAR_THRESHOLD)
        )

        # Creative CPU requirements
        cpu_pattern = '|'.join(self.CREATIVE_CPU_KEYWORDS)
        is_creative_cpu = df['CPU'].str.contains(
            cpu_pattern, case=False, na=False, regex=True
        )

        # Creative GPU requirements
        gpu_pattern = '|'.join(self.CREATIVE_GPU_KEYWORDS)
        is_creative_gpu = df['GPU'].str.contains(
            gpu_pattern, case=False, na=False, regex=True
        )

        # Combined filter: Apple M-series OR (creative CPU AND creative GPU)
        creative_mask = is_apple_m | (is_creative_cpu & is_creative_gpu)

        return df[creative_mask]

    def _calculate_final_scores(self, df: pd.DataFrame) -> None:
        """
        Calculate final scores and classifications with improved logic.

        Args:
            df: DataFrame to update with final scores
        """
        # Clean up temporary column score columns
        score_columns = [col for col in df.columns if col.startswith('column_score_')]
        df.drop(columns=score_columns, inplace=True)

        # Round and calculate scores
        df['head_score'] = df['head_score'].round(2)
        df['modifier_score'] = df['modifier_score'].round(2)
        df['total_score'] = (df['head_score'] + df['modifier_score']).round(2)

        # Improved score normalization
        df['Score'] = np.where(
            df['total_score'] > self.config.CLASSIFICATION_THRESHOLD,
            100.0,
            np.maximum(0, (df['total_score'] / self.config.CLASSIFICATION_THRESHOLD) * 100)
        ).round(2)

    def _classify_rows(self, df: pd.DataFrame, name: str) -> None:
        """
        Classify rows based on scoring with improved logic.

        Args:
            df: DataFrame to classify
            name: Classification name
        """
        # Balanced classification with proportional requirements
        scorePercentageHead= 0.5
        scorePercentageModifier= 0.4
        if name == "Creative_Gaming" or name== "Gaming_Creative":
            scorePercentageHead= 0.6
            scorePercentageModifier= 0.3

        balanced_mask = (
                (df['total_score'] > self.config.CLASSIFICATION_THRESHOLD) &
                (df['head_score'] >= scorePercentageHead * df['total_score']) &
                (df['modifier_score'] >= scorePercentageModifier * df['total_score'])
        )
        if name == "Creative_Everyday" or name== "Creative_Education":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('creative', case=False, na=False) , name, 'not classified')
        elif name == "Gaming_Everyday" or name== "Gaming_Education":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('gaming', case=False, na=False) , name, 'not classified')
        elif name=="Everyday_Gaming":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('everyday', case=False, na=False) & df['MultiCategories'].str.contains('gaming', case=False, na=False) , name, 'not classified')
        elif name=="Everyday_Creative":
            df['Classification'] = np.where(df['MultiCategories'].str.contains('everyday', case=False, na=False) & df['Score']>=70 , name, 'not classified')
        else:
            df['Classification'] = np.where(balanced_mask, name, 'not classified')

    def classify_single(self, cocos_path: Union[str, Path], name: str,
                        laptop_path: Union[str, Path]) -> ClassificationResult:
        """
        Classify a single cocos file with improved error handling.

        Args:
            cocos_path: Path to cocos file
            name: Classification name
            laptop_path: Path to laptop data

        Returns:
            ClassificationResult object
        """
        try:
            # Load data
            df = self._load_laptop_data(laptop_path)
            df = self._initialize_scores(df)

            # Load cocos data
            cocos_data = read_cocos_with_scene(str(cocos_path))
            if cocos_data is None:
                return ClassificationResult(name, None, "Failed to load cocos data")

            # Process properties
            self._process_all_properties(df, cocos_data)

            # Apply specialized filters
            if "creative" in name.lower():
                df = self._apply_creative_filter(df)

            # Calculate final scores and classify
            self._calculate_final_scores(df)
            self._classify_rows(df, name)

            # Filter to only classified results
            classified_df = df[df['Classification'] == name]
            if not classified_df.empty:
                classified_df = classified_df.drop(columns=['Length','Width','Height','ItemWeight','MultiCategories'])
                # Commented out to allow Amazon laptops to be recommended (since all laptops in the dataset are from Amazon):
                # classified_df = classified_df[classified_df['Store'] !='Amazon']
            return ClassificationResult(name, classified_df if not classified_df.empty else None)

        except Exception as e:
            self.logger.error(f"Error classifying {cocos_path}: {e}")
            return ClassificationResult(name, None, str(e))

    def classify_batch(self, prototype_dir: Union[str, Path], laptop_path: Union[str, Path],
                       balanced: bool = True, max_workers: int = None) -> Tuple[pd.DataFrame, ProcessingStats]:
        """
        Classify all cocos files in a directory with parallel processing.

        Args:
            prototype_dir: Directory containing cocos files
            laptop_path: Path to laptop data
            balanced: Whether to use balanced classification
            max_workers: Maximum number of worker processes

        Returns:
            Tuple of (combined DataFrame, processing statistics)
        """
        prototype_dir = Path(prototype_dir)

        if not prototype_dir.is_dir():
            raise ValueError(f"Invalid directory: {prototype_dir}")

        # Find all cocos files
        cocos_files = list(prototype_dir.glob("*.txt"))
        stats = ProcessingStats(total_files=len(cocos_files))

        self.logger.info(f"Found {len(cocos_files)} cocos files in {prototype_dir}")
        self.logger.info(f"Using {'balanced' if balanced else 'unbalanced'} classification")

        all_results = []

        # Process files with progress bar
        with tqdm(cocos_files, desc="Processing files", unit="file") as pbar:
            for cocos_file in pbar:
                name = cocos_file.stem
                result = self.classify_single(cocos_file, name, laptop_path, balanced)

                if result.error:
                    stats.failed_files += 1
                    stats.inconsistent_files.append(str(cocos_file))
                    self.logger.warning(f"Failed to process {cocos_file}: {result.error}")
                elif result.df is not None:
                    all_results.append(result.df)
                    stats.successful_files += 1
                else:
                    stats.failed_files += 1

        # Combine all results
        if all_results:
            combined_df = pd.concat(all_results, ignore_index=True)
        else:
            combined_df = pd.DataFrame()

        # Log statistics
        self.logger.info(f"Processing complete: {stats.successful_files}/{stats.total_files} successful")
        if stats.inconsistent_files:
            self.logger.warning(f"Inconsistent files: {stats.inconsistent_files}")

        return combined_df, stats

    def save_results(self, df: pd.DataFrame, output_path: Union[str, Path],
                     create_dirs: bool = True) -> None:
        """
        Save classification results to file.

        Args:
            df: DataFrame to save
            output_path: Output file path
            create_dirs: Whether to create directories if they don't exist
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
    """Enhanced main function with better structure."""
    # Configuration
    prototype_dir = Path("../../../data/cocos")
    laptop_data_path = Path("../../../data/LaptopDataCleanedCategory.parquet")
    output_dir = Path("../../data/ClassificationAnalysis")

    config = ScoreClassifier()
    classifier = LaptopClassifier(config)

    try:
        # Run batch classification
        results_df, stats = classifier.classify_batch(
            prototype_dir, laptop_data_path, balanced=True
        )

        if not results_df.empty:
            # Save results
            output_file = output_dir / "ClassifiedBalancedThresholdBased.parquet"
            classifier.save_results(results_df, output_file)
        else:
            logger.warning("No classification results to save")

        # Print summary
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