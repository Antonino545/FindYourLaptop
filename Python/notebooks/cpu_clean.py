import re
import pandas as pd

def normalize_cpu_full(cpu_series: pd.Series) -> pd.Series:
    def clean_cpu(raw: str) -> str:
        if pd.isna(raw) or not str(raw).strip():
            return None
        s = str(raw).strip().lower()

        # Handle compact/inconsistent names first
        s = re.sub(r'intel\s*corem?(3|5|7|9)', r'i\1', s)        # intelcorem3 → i3
        s = re.sub(r'core-?i(3|5|7|9)', r'i\1', s)               # core-i3 → i3
        s = re.sub(r'apple-m(\d+)-\1', r'apple-m\1', s)          # apple-m4-m4 → apple-m4
        s = re.sub(r'amd-ryzen-(3|5|7|9)', r'r\1', s)            # amd-ryzen-7 → r7
        s = re.sub(r'ryzen(3|5|7|9)-?(\d+[a-zA-Z]*)', r'R\1-\2', s)

        # Remove parentheses, processor/up to/GHz/cache/cores/threads
        s = re.sub(r'\(.*?\)', '', s)
        s = re.sub(r'(?i)\b(processor|processore|up to)\b.*', '', s)
        s = re.sub(r'(?i)\b\d+(\.\d+)?\s*ghz\b', '', s)
        s = re.sub(r'(?i)\b\d+\s*mb(?:\s*cache)?\b', '', s)
        s = re.sub(r'(?i)\b\d+\s*core[s]?\b', '', s)
        s = re.sub(r'(?i)\b\d+\s*thread[s]?\b', '', s)
        s = re.sub(r'[\(\),;:\s]+$', '', s)
        s = re.sub(r'\s{2,}', ' ', s).strip()

        # Standardize dashes and remove duplicates like i7-i7 → i7
        s = re.sub(r'[-\s]+', '-', s)
        s = re.sub(r'\b(i3|i5|i7|i9|r3|r5|r7|r9|a4|a6|a8|a9|a10|athlon(?:-gold|-silver)?|pentium|celeron)-\1\b', r'\1', s)

        # Intel Core i3/i5/i7/i9
        s = re.sub(r'intel\s*core\s*i(3|5|7|9)-?(\d+[a-zA-Z]*)?', r'I\1-\2', s)
        s = re.sub(r'intel\s*i(3|5|7|9)-?(\d+[a-zA-Z]*)', r'I\1-\2', s)

        # AMD Ryzen
        s = re.sub(r'amd\s*ryzen\s*(3|5|7|9)(\d+[a-zA-Z]*)?', r'R\1-\2', s)
        s = re.sub(r'amd-ryzen-(3|5|7|9)', r'R\1', s)
        # AMD Athlon
        s = re.sub(r'amd\s*athlon\s*gold\s*(\d+[a-zA-Z]*)', r'Athlon-Gold-\1', s)
        s = re.sub(r'amd\s*athlon\s*silver\s*(\d+[a-zA-Z]*)', r'Athlon-Silver-\1', s)
        s = re.sub(r'amd\s*athlon\s*(\d+[a-zA-Z]*)', r'Athlon-\1', s)

        # AMD A-series
        s = re.sub(r'amda(4|6|8|9|10)', r'A\1', s)
        s = s.replace('r-series', 'Ryzen')

        # Intel Pentium
        s = re.sub(r'pentium-+intelpentium\s*silver\s*n?(\d+[a-zA-Z]*)', r'Pentium-Silver-N\1', s)
        if 'pentium' in s:
            s = re.sub(r'\b(n\d{2,4})\b', r'Pentium-\1', s)

        # Intel Celeron
        s = re.sub(r'celeron\s*-?\s*n?(\d+[a-zA-Z]*)', r'Celeron-N\1', s)
        s = re.sub(r'celeron-?celeron', 'Celeron', s)
        s= re.sub(r'inteli(3|5|7|9)', r'i\1', s)  # inteli3 → i3
        s= re.sub(r'intel-i(3|5|7|9)', r'i\1', s)
        s= re.sub(r'core-i(3|5|7|9)', r'i\1', s)
        s = re.sub(r'intelpentium\s*silver\s*n?(\d+[a-zA-Z]*)', r'Pentium-Silver-N\1',
                   s)  # handles intelpentiumsilvern5030
        s = re.sub(r'pentium-pentium', 'Pentium', s)
        s = re.sub(r'celeron-celeron', 'Celeron', s)
        s = re.sub(r'pentium-other', 'Pentium', s)
        # Apple M1/M2/M3

        m = re.search(r'apple\s*(m\d+)(?:\s*(pro|max|ultra))?', s, re.I)
        if m:
            mnum = m.group(1).upper()
            suffix = m.group(2).title() if m.group(2) else ''
            return f"APPLE-{mnum}" + (f" {suffix}" if suffix else "")

        # Remove trailing dash
        s = re.sub(r'-+$', '', s)
        s= re.sub(r'apple-m(\d+)-m(\d+)', r'apple-m\1', s)
        # Uppercase
        s = s.upper()
        return s if s != 'NAN' else None

    return cpu_series.apply(clean_cpu)
