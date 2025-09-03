import re


def clean_cpu(df, CPU_COLUM):
    """Cleans CPU column by normalizing names and removing invalid entries."""
    df = df.copy().dropna(subset=[CPU_COLUM])
    df[CPU_COLUM] = df[CPU_COLUM].astype(str).str.lower()

    # Combined substitution patterns
    patterns = [
        (r'AMD Ryzen (\d)\s*-\s*(\d{4}[UHX]?)', r'r\1-\2'),
        (r'\b(?:intel\s*core\s*)?i([3579])[-\s–_]*([1-9]\d{3})[a-zA-Z]*\b', r'i\1-\2'),
        (r'\bi([3579])(\d{4}[A-Za-z]?)\b', r'i\1-\2'),
        (r'core-?i([3579])', r'i\1'),
        (r'inteli', 'i'),
        (r'intel-xeon', 'Intel-Xeon'),
        (r'_m', 'intel-core-m'),
        (r'intelatom', 'intel-atom'),
        (r'amdryzen|ryzen', 'r'),
        (r'r-?(\d)(\d{4})(u?)', r'r\1-\2\3'),
        (r'amda(\d)', r'amd-a\1'),
        (r'celeronn(\d{4})', r'celeron-n\1'),
        (r'celeron(\d{4})u', r'celeron-\1u'),
        (r' |-family', '-'),
        (r'pentiumother', 'pentium'),
        (r'core-i([3579])', r'i\1'),
        (r'i[3579]-family', lambda m: m.group(0).split('-')[0]),
        (r'intel-i([3579])', r'i\1'),
        (r'(?:amd)athlon(silver|gold)(\d{4})u', r'amd-athlon-\1-\2u'),
        (r'(?:intel)?pentium(silver|gold)n?(\d{4})', r'intel-pentium-\1-n\2'),
        (r'intel\s*core\s*m([3579])', r'intel-core-m-\1'),
        (r'\b(?:APPLE\s*)?M(\d+)\s*(MAX|PRO|ULTRA)?', r'Apple-M\1-\2')
    ]

    for pattern, replacement in patterns:
        df[CPU_COLUM] = df[CPU_COLUM].str.replace(pattern, replacement, regex=True, case=False)

    # Clean up multiple dashes and strip
    df[CPU_COLUM] = df[CPU_COLUM].str.replace(r'-+', '-', regex=True).str.strip('-')

    # Remove invalid values
    invalid_values = {'8032', 'intel-mobile-cpu', 'unknown'}
    return df[~df[CPU_COLUM].isin(invalid_values)]


def extract_cpu_from_title(title, current_cpu_model, brand, year):
    """Extract CPU model from product title."""
    if not isinstance(title, str):
        title = str(title)

    # Apple M-series chips (2020+)
    if brand.lower() == "apple" and year >= 2020:
        apple_match = re.search(r"(?:Apple\s*)?(M[1-9](?:\s*(?:Pro|Max|Ultra))?)", title, re.IGNORECASE)
        if apple_match:
            return apple_match.group(0).strip().upper().replace(" ", "")

    # Primary CPU patterns
    cpu_patterns = [
        r"Intel\s*(Core|Pentium|Celeron|Xeon|Atom|Evo)?\s*i?[3579][- ]?\d{3,4}[A-Z]?",
        r"(?:Celeron|Pentium|Xeon|Athlon|Core|Ryzen|Threadripper)\s*\d+[- ]?\d{4}[A-Z]?",
        r"i[3579][- ]?\d{4}[A-Z]?",
        r"r[3579][- ]?\d{4}[A-Z]?",  # Per catturare r5, r7, ecc.
        r"Ryzen\s*\d+[- ]?\d{4}[UHX]?",
        r"Celeron\s*(?:N)?\d{4}[A-Z]?",
        r"Intel\s*Core\s*m\d",
        r"PowerPC\s*G\d",
        r"Snapdragon\s*\d+(?:cx|Gen)?\s*\d?",
        r"Exynos\s*\d+",
        r"A(?:10|12|13|14|8|9|6|4|2|1)[- ]?\d{3,4}[A-Z]?",
        r"AMD\s*Athlon\s*(?:Gold|Silver)\s*\d{3,4}U",
        r"Intel\s*(?:Core\s*H\s*Series|Pentium\s*Silver\s*N\d{4})",
        r"AMD\s*A[4-9]-Series"
    ]

    matches = []
    for pattern in cpu_patterns:
        matches.extend(re.finditer(pattern, title, re.IGNORECASE))

    if matches:
        # Score matches by detail level (digits + length + separators)
        candidates = [(m.group(0).strip(),
                       sum(c.isdigit() for c in m.group(0)) +
                       (1 if any(sep in m.group(0) for sep in ['-', ' ']) else 0) +
                       len(m.group(0)) / 10)
                      for m in matches]
        best_match = max(candidates, key=lambda x: x[1])[0]
        return best_match.upper().replace(" ", "")

    # Fallback: generic Intel Core patterns
    fallback = re.search(r"Intel\s*Core\s*i[579]\b", title, re.IGNORECASE)
    if fallback:
        return fallback.group(0).strip().upper().replace(" ", "")

    return current_cpu_model


if __name__ == '__main__':
    # Test the function
    test_title = '2021 Apple MacBook Pro with Apple M1 Max Chip (16-inch, 32GB RAM, 1TB SSD Storage) (QWERTY English) Silver (Renewed)'
    result = extract_cpu_from_title(test_title, 'i7', 'Apple', 2024)
    print(result)  # Should output: M1MAX
