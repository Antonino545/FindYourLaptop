import os
import pandas as pd
import ast

def clean_string(x):
    """
    Clean string by removing non-ASCII characters
    """
    return x.encode('ascii', 'ignore').decode('ascii') if isinstance(x, str) else x

def main():
    file_input = "../Data/Cleaning/AmazonLaptopData.parquet"
    print("Loading data...")

    if os.path.exists(file_input):
        try:
            df = pd.read_parquet(file_input)
            print("Data loaded successfully.")
        except ValueError as e:
            print(f"An error occurred while loading the data: {e}")
            return
        except Exception as e:
            print(f"An unexpected error occurred: {e}")
            return
    else:
        print(f"File '{file_input}' not found. Please download it from the link in the README.")
        return

    if df is not None and not df.empty:
        try:
            if df.ndim != 2:
                print(f"Unexpected number of dimensions: {df.ndim}")
                return

            df = df[["title", "details", "store"]]
            df.loc[:, 'details'] = df['details'].apply(ast.literal_eval)

            # Expand 'details' dictionary into multiple columns
            details_df = df['details'].apply(pd.Series)

            # Concatenate the new columns with the original DataFrame
            laptop = pd.concat([df.drop(columns=['details']), details_df], axis=1)

            # Remove or replace problematic characters
            laptop = laptop.applymap(clean_string)

            laptop.to_csv("../Data/Cleaning/AmazonLaptopData.csv", index=False, encoding='utf-8')

            try:
                os.remove(file_input)
                print(f"{file_input} has been deleted.")
            except FileNotFoundError:
                print(f"{file_input} does not exist.")
            except Exception as e:
                print(f"An error occurred: {e}")
            print("Data saved to AmazonLaptopData.csv")
        except Exception as e:
            print(f"An error occurred during data processing: {e}")
    else:
        print("The DataFrame is empty or not loaded correctly.")

if __name__ == "__main__":
    main()