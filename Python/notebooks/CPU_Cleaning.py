import re

def _clean_model_token(tok: str) -> str:
    tok = (tok or "").strip()
    tok = re.sub(r'^["\']|["\']$', '', tok).strip()
    tok = re.sub(r'\s+', ' ', tok).upper()
    return tok

def _strip_specs(s: str) -> str:
    """Remove parenthetical specs and long 'processor'/'up to' descriptions and GHZ/cache/cores/threads."""
    if not s:
        return s
    s = str(s)

    # remove parentheses and their content
    s = re.sub(r'\(.*?\)', '', s)

    # remove 'processor' or 'processore' and everything after it
    s = re.sub(r'(?i)\b(processor|processore)\b.*$', '', s)

    # remove 'up to ...' trailing fragments
    s = re.sub(r'(?i)\bup to\b.*$', '', s)

    # remove explicit GHZ / cache / cores / threads fragments that might remain
    s = re.sub(r'(?i)\b\d+(\.\d+)?\s*ghz\b', '', s)
    s = re.sub(r'(?i)\b\d+\s*mb(?:\s*cache)?\b', '', s)
    s = re.sub(r'(?i)\b\d+\s*core[s]?\b', '', s)
    s = re.sub(r'(?i)\b\d+\s*thread[s]?\b', '', s)

    # remove lingering punctuation and extra spaces
    s = re.sub(r'[,;:\s]+$', '', s).strip()
    s = re.sub(r'\s{2,}', ' ', s).strip()
    return s

def clean_cpu(raw) -> str:
    """Normalized CPU token after stripping specs. Robust for empty inputs."""
    if raw is None:
        return raw
    s = str(raw).strip()
    if not s:
        return ""   # guard: empty input -> empty result

    # Pre-clean long specs
    s = _strip_specs(s)

    # After stripping specs, guard again (could be empty)
    if not s or s.strip() == "":
        return ""

    # Basic cleanup: remove stray parentheses left, collapse spaces
    s = re.sub(r'[\(\)]', '', s).strip()
    s = re.sub(r'\s+', ' ', s).strip()

    # If already in canonical-ish form like "I7-1260P" or "R7-5700U" or "APPLE-M2", normalize and return
    if re.match(r'^(I(U|P)?\d?-).+', s, re.I) or re.match(r'^(R\d?-).+', s, re.I) or re.match(r'^APPLE-', s, re.I):
        parts = s.split('-', 1)
        if len(parts) == 2:
            prefix = parts[0].upper()
            model = _clean_model_token(parts[1])
            return f"{prefix}-{model}"
        return s.upper()

    # split into prefix area and model area (prefer last dash)
    parts = s.rsplit('-', 1)
    if len(parts) == 2:
        prefix_area, model_area = parts[0].strip(), parts[1].strip()
    else:
        tokens = s.split()
        if len(tokens) == 0:
            return ""
        if len(tokens) == 1:
            prefix_area, model_area = tokens[0], ""
        else:
            prefix_area = ' '.join(tokens[:-1])
            model_area = tokens[-1]

    prefix = prefix_area.strip()
    model = model_area.strip()

    # APPLE M-series
    m = re.search(r'apple\s*(m\d+)(?:\s*(pro|max|ultra))?', prefix, re.I)
    if m:
        mnum = m.group(1).upper()
        suffix = m.group(2).title() if m.group(2) else ''
        return f"APPLE-{mnum}" + (f" {suffix}" if suffix else "")
    if re.search(r'\bapple\b', s, re.I):
        mm = re.search(r'(M\d+)', s, re.I)
        suf = re.search(r'\b(pro|max|ultra)\b', s, re.I)
        if mm:
            return f"APPLE-{mm.group(1).upper()}" + (f" {suf.group(1).title()}" if suf else "")

    # INTEL family
    if re.search(r'\bintel\b', s, re.I) or re.search(r'\bi[3579]\b', s, re.I) or re.search(r'\bcore\b', s, re.I):
        mod = ''
        if re.search(r'\bultra\b', s, re.I) or re.search(r'\bcore ultra\b', s, re.I):
            mod = 'U'
        elif re.search(r'\bpro\b', s, re.I) or re.search(r'\bcore pro\b', s, re.I):
            mod = 'P'
        m_i = re.search(r'\bi\s*([3579])\b', s, re.I) or re.search(r'\b([3579])\b', prefix, re.I)
        digit = m_i.group(1) if m_i else ''
        if not digit:
            m_core = re.search(r'core\s*([3579])', s, re.I)
            if m_core:
                digit = m_core.group(1)
        model_tok = _clean_model_token(model)
        model_tok = re.sub(r'^(I[3579]-)+', '', model_tok, flags=re.I)
        prefix_out = 'I' + (mod if mod else '') + (digit if digit else '')
        if model_tok:
            return f"{prefix_out}-{model_tok}"
        else:
            return prefix_out

    # AMD Ryzen / Ryzen AI
    if re.search(r'\bamd\b', s, re.I) or re.search(r'\bryzen\b', s, re.I):
        m_ry = re.search(r'ryzen(?:\s*ai)?\s*([3579])', s, re.I)
        digit = m_ry.group(1) if m_ry else ''
        model_tok = _clean_model_token(model)
        if digit:
            return f"R{digit}-{model_tok}"
        return f"R-{model_tok}"

    # Intel Celeron / Pentium
    if re.search(r'celeron', s, re.I):
        model_tok = _clean_model_token(model or prefix.split()[-1])
        return f"CELERON-{model_tok}"
    if re.search(r'pentium', s, re.I):
        model_tok = _clean_model_token(model or prefix.split()[-1])
        return f"PENTIUM-{model_tok}"

    # Snapdragon / Qualcomm
    if re.search(r'snapdragon|qualcomm', s, re.I):
        brand = 'SNAPDRAGON'
        mvar = re.search(r'(x\s*plus|x\s*elite|plus|elite)', s, re.I)
        var = (' ' + mvar.group(1).upper().replace('  ', ' ')) if mvar else ''
        model_tok = _clean_model_token(model) if model else ''
        if model_tok:
            return f"{brand}{var} - {model_tok}"
        return f"{brand}{var}".strip()

    # Mediatek / MT
    if re.search(r'mediatek|mt', s, re.I):
        model_tok = _clean_model_token(model or prefix.split()[-1])
        return f"MEDIATEK-{model_tok}"

    # small codes like N100, N4500
    m_small = re.search(r'\b(N\d{2,4})\b', s, re.I)
    if m_small:
        return m_small.group(1).upper()

    # fallback
    s_clean = re.sub(r'\s+', ' ', s).strip()
    return _clean_model_token(s_clean)

# Precompilazione dei pattern regex
APPLE_PATTERN = re.compile(r"(?:Apple\s*)?(M[1-9](?:\s*(?:Pro|Max|Ultra))?)", re.IGNORECASE)

PRIMARY_PATTERN = re.compile(
    r"(Intel\s*(Core|Pentium|Celeron|Xeon|Atom|Evo)?\s*i?[3579][- ]?\d{3,4}[A-Z]?|"
    r"(?:Celeron|Pentium|Xeon|Athlon|Core|Ryzen|Threadripper)\s*\d+[- ]?\d{4}[A-Z]?|"
    r"i[3579][- ]?\d{4}[A-Z]?|"
    r"Ryzen\s*\d+[- ]?\d{4}[UHX]?|"
    r"Celeron\s*\d{4}[A-Z]?|"
    r"Celeron\s*N\d{4}|"
    r"Intel\s*Core\s*m\d|"
    r"PowerPC\s*G\d|"
    r"Snapdragon\s*\d+(?:cx|Gen)?\s*\d?|"
    r"Exynos\s*\d+|"
    r"PowerPC\s*G4|"
    r"A(?:10|12|13|14|8|9|6|4|2|1)[- ]?\d{3,4}[A-Z]?|"
    r"AMD\s*Athlon\s*(?:Gold|Silver)\s*\d{3,4}U|"
    r"Intel\s*Core\s*H\s*Series|"
    r"Intel\s*Pentium\s*Silver\s*N\d{4}|"
    r"AMD\s*A[4-9]-Series|"
    r"AMD\s*A(?:10|12|13|14|8|9|6|4|2|1))",
    re.IGNORECASE
)

FALLBACK_PATTERN = re.compile(r"Intel\s*Core\s*i[579]\b", re.IGNORECASE)
def score_cpu_candidate(candidate):
    """
    Funzione di scoring per valutare il dettaglio del match:
      - Conta il numero di cifre (più cifre indicano solitamente una specifica più dettagliata).
      - Aggiunge un bonus se è presente un trattino o uno spazio.
      - Aggiunge un bonus proporzionale alla lunghezza del match.
    """
    digit_count = sum(1 for c in candidate if c.isdigit())
    bonus = 1 if ('-' in candidate or ' ' in candidate) else 0
    length_bonus = len(candidate) / 10  # bonus basato sulla lunghezza
    return digit_count + bonus + length_bonus



def extract_cpu_from_title(title, current_cpu_model, brand, year):
    """
    Estrae il modello di CPU dal titolo seguendo questo iter:

    1. Se il brand è "Apple" e l'anno è >= 2020, controlla prioritariamente per un processore
       Apple silicon (es. M1, M1 Pro, M1 Max, M2, ecc.). Se trovato, lo restituisce.

    2. Altrimenti, cerca in modo generico altri modelli di CPU (Intel, AMD, ecc.) utilizzando PRIMARY_PATTERN.
       Se vengono trovati più match, ne viene scelto quello "più dettagliato" tramite la funzione di scoring.

    3. Se non viene trovato alcun match, cerca il FALLBACK_PATTERN ("Intel Core i5").

    4. In mancanza di qualsiasi match, restituisce il current_cpu_model.

    Questa funzione è robusta anche se utilizzata all'interno di un DataFrame con .apply,
    in quanto converte il titolo in stringa se necessario.
    """
    # Se il titolo non è una stringa (ad esempio NaN o altro), lo convertiamo
    if not isinstance(title, str):
        title = str(title)

    # Passo 1: Controllo prioritario per Apple silicon (per dispositivi Apple recenti)
    if brand.lower() == "apple" and year >= 2020:
        match_apple = APPLE_PATTERN.search(title)
        if match_apple:
            return match_apple.group(0).strip().upper().replace(" ", "")

    # Passo 2: Estrazione generica con PRIMARY_PATTERN
    matches = list(PRIMARY_PATTERN.finditer(title))
    if matches:
        candidates = [m.group(0).strip() for m in matches]
        best_candidate = max(candidates, key=score_cpu_candidate)
        return best_candidate.upper().replace(" ", "")

    # Passo 3: Se non ci sono match, usa il FALLBACK ("Intel Core i5")
    match_fallback = FALLBACK_PATTERN.search(title)
    if match_fallback:
        return match_fallback.group(0).strip().upper().replace(" ", "")

    # Passo 4: Nessun match trovato: restituisce il modello attuale
    return current_cpu_model

