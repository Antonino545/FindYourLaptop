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
