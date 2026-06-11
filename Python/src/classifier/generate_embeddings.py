import os
import sys
import pandas as pd
import numpy as np
from pathlib import Path
from tqdm import tqdm

def format_description(row):
    parts = []
    if pd.notna(row.get('Brand')):
        parts.append(f"Brand: {row['Brand']}")
    if pd.notna(row.get('Title')):
        parts.append(f"Title: {row['Title']}")
    if pd.notna(row.get('CPU')):
        parts.append(f"CPU: {row['CPU']}")
    if pd.notna(row.get('RAM')):
        parts.append(f"RAM: {row['RAM']} GB")
    if pd.notna(row.get('Storage')):
        parts.append(f"Storage: {row['Storage']}")
    if pd.notna(row.get('GPU')):
        parts.append(f"GPU: {row['GPU']}")
    if pd.notna(row.get('OS')):
        parts.append(f"OS: {row['OS']}")
    if pd.notna(row.get('Price')) and row['Price'] > 0:
        parts.append(f"Price: ${row['Price']:.2f}")
    if pd.notna(row.get('ScreenSize')):
        parts.append(f"Screen: {row['ScreenSize']} inches")
    return ". ".join(parts)

def main():
    # Setup paths
    base_dir = Path(__file__).resolve().parent.parent.parent.parent
    laptop_data_path = base_dir / "data" / "LaptopDataCleanedCategory.parquet"
    output_embeddings_path = base_dir / "data" / "laptop_embeddings.npy"

    print(f"Loading laptop data from: {laptop_data_path}")
    if not laptop_data_path.exists():
        print(f"Error: Dataset not found at {laptop_data_path}")
        sys.exit(1)

    df = pd.read_parquet(laptop_data_path)
    print(f"Loaded {len(df)} laptops.")

    print("Formatting laptop specifications into descriptions...")
    descriptions = [format_description(row) for _, row in df.iterrows()]

    print("Importing sentence-transformers and loading model...")
    from sentence_transformers import SentenceTransformer
    
    # Initialize the lightweight, fast multilingual MiniLM model
    model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
    
    print("Generating vector embeddings (this might take a minute)...")
    # Generate embeddings in batches
    embeddings = model.encode(
        descriptions, 
        batch_size=128, 
        show_progress_bar=True, 
        convert_to_numpy=True
    )
    
    print(f"Saving embeddings to: {output_embeddings_path}")
    np.save(output_embeddings_path, embeddings)
    print("Vector embeddings generated and saved successfully!")
    print(f"Embeddings shape: {embeddings.shape}")

if __name__ == '__main__':
    main()
