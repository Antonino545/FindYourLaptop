import pandas as pd
import ast


def clean_string(x):
    """
    Clean string by removing non-ASCII characters
    """
    return x.encode('ascii', 'ignore').decode('ascii') if isinstance(x, str) else x

def main():
    print("Loading data...")
    df = pd.read_parquet("../Data/AmazonLaptopData.parquet")
    df = df[["title", "details", "store"]]
    df.loc[:, 'details'] = df['details'].apply(ast.literal_eval)

    # Expand 'details' dictionary into multiple columns
    details_df = df['details'].apply(pd.Series)

    # Concatenate the new columns with the original DataFrame
    laptop = pd.concat([df.drop(columns=['details']), details_df], axis=1)

    # Remove or replace problematic characters
    laptop = laptop.map(clean_string)

    laptop.to_csv("../Data/AmazonLaptopData.csv", index=False, encoding='utf-8')
    print("Data saved to AmazonLaptopData.csv")

if __name__ == "__main__":
    main()