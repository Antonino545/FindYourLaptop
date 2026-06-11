import os
import sys
import pandas as pd

# Add the directory to python path if needed
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from Expanded import expand_cpu, expand_gpu

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    parquet_path = os.path.join(base_dir, '../../data/LaptopDataCleanedCategory.parquet')

    if not os.path.exists(parquet_path):
        print(f"Error: Parquet file not found at {parquet_path}")
        sys.exit(1)

    print(f"Loading dataset from {parquet_path}...")
    df = pd.read_parquet(parquet_path)

    # Preserve raw values if not already preserved
    if 'CPU_raw' not in df.columns:
        print("Preserving raw CPU column as CPU_raw...")
        df['CPU_raw'] = df['CPU']
    if 'GPU_raw' not in df.columns:
        print("Preserving raw GPU column as GPU_raw...")
        df['GPU_raw'] = df['GPU']

    # Standardize CPU and GPU columns
    print("Standardizing CPU column...")
    df['CPU'] = df['CPU_raw'].apply(expand_cpu)
    print("Standardizing GPU column...")
    df['GPU'] = df['GPU_raw'].apply(expand_gpu)

    # Clean Storage column (removing redundant RAM parts)
    import re
    def clean_storage_val(storage_str, ram_val):
        if not storage_str or pd.isna(storage_str):
            return storage_str
        
        storage = str(storage_str).lower().strip()
        ram = str(ram_val).lower().strip()
        
        parts = [p.strip() for p in storage.split('+') if p.strip()]
        cleaned_parts = []
        
        # Check if there is any large storage component (>= 120GB/128GB or TB)
        has_large_storage = any(
            ('tb' in p) or 
            (re.search(r'^(120|128|256|512|500|960)\s*gb$', p))
            for p in parts
        )
        
        for p in parts:
            # Match digits and unit
            m = re.search(r'^(\d+)\s*(gb|tb)?$', p)
            if m:
                num = m.group(1)
                unit = m.group(2) or ''
                
                # 1. If this part represents the RAM (e.g. "32gb" when RAM is 32)
                if num == ram and unit == 'gb':
                    continue
                
                # 2. If we have a large storage component, remove any small parts that look like RAM
                if has_large_storage and unit == 'gb' and num in ['8', '12', '16', '24', '32', '64']:
                    continue
                    
            cleaned_parts.append(p)
            
        # If nothing is left, fallback to original
        if not cleaned_parts:
            cleaned_parts = parts
            
        return '+'.join(cleaned_parts)

    print("Cleaning Storage column...")
    df['Storage'] = df.apply(lambda r: clean_storage_val(r['Storage'], r['RAM']), axis=1)

    print(f"Saving standardized dataset back to {parquet_path}...")
    df.to_parquet(parquet_path, index=False)
    print("Dataset successfully standardized!")

if __name__ == '__main__':
    main()
