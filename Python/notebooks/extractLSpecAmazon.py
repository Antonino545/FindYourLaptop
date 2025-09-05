import re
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

