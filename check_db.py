import pandas as pd

df = pd.read_parquet('data/LaptopDataCleanedCategory.parquet')
print(f'Colonne: {list(df.columns)}')
print(f'Righe totali: {len(df)}')
print()
if 'OldPrice' in df.columns:
    discounted = df[(df['OldPrice'].notna()) & (df['OldPrice'] > df['Price']) & (df['Price'] > 0)]
    print(f'✅ OldPrice TROVATO!')
    print(f'Laptop con sconto reale: {len(discounted)}')
    print(discounted[['Title', 'Price', 'OldPrice']].head(10))
else:
    print('❌ OldPrice NON trovato nel parquet')
