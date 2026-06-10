import re
import pandas as pd

def normalize_cpu_full(cpu_series: pd.Series) -> pd.Series:
    def clean_cpu(raw: str) -> str:
        if pd.isna(raw) or not str(raw).strip():
            return None
        s = str(raw).strip().lower()

        # Handle Intel Core Ultra
        s = re.sub(r'(?:intel\s*)?core\s*ultra\s*i?(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'IU\1-\2', s)
        # Handle normal Intel Core i3/i5/i7/i9
        s = re.sub(r'(?:intel\s*)?core\s*i?(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'I\1-\2', s)
        s = re.sub(r'core-?i(3|5|7|9)', r'i\1', s)

        # Apple M-series
        m = re.search(r'apple\s*(m\d+)(?:\s*(pro|max|ultra))?', s, re.I)
        if m:
            mnum = m.group(1).upper()
            suffix = m.group(2).title() if m.group(2) else ''
            return f"APPLE-{mnum}" + (f" {suffix}" if suffix else "")

        # AMD Ryzen
        s = re.sub(r'(?:amd\s*)?ryzen\s*(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'R\1-\2', s)
        # AMD Athlon
        s = re.sub(r'(?:amd\s*)?athlon\s*gold\s*(\d+[a-zA-Z]*)', r'Athlon-Gold-\1', s)
        s = re.sub(r'(?:amd\s*)?athlon\s*silver\s*(\d+[a-zA-Z]*)', r'Athlon-Silver-\1', s)
        s = re.sub(r'(?:amd\s*)?athlon\s*(\d+[a-zA-Z]*)', r'Athlon-\1', s)

        # Intel Pentium / Celeron cleanup
        s = re.sub(r'celeron\s*-?\s*n?(\d+[a-zA-Z]*)', r'Celeron-N\1', s)
        s = re.sub(r'pentium\s*silver\s*n?(\d+[a-zA-Z]*)', r'Pentium-Silver-N\1', s)

        # Remove unwanted characters
        s = re.sub(r'[\(\),;:\s]+$', '', s)
        s = re.sub(r'\s{2,}', ' ', s).strip()
        s = re.sub(r'-+$', '', s)

        # Standardize dashes
        s = re.sub(r'[-\s]+', '-', s)
        s = s.upper()

        return s if s != 'NAN' else None

    return cpu_series.apply(clean_cpu)
