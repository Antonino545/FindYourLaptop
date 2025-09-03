from amzpy import AmazonScraper
import  pandas as pd
# Create scraper for Amazon Italy
scraper = AmazonScraper(country_code='it')

# Search for laptops
search_results = scraper.search_products('portatili ',max_pages=30)
search_results= pd.DataFrame(search_results)
search_results.to_csv('Data/Cleaning/Laptops.csv',index=False)
