"""
intent_detection.py
-------------------
Detects user search intents from free-text queries and UI tags.

Public API
~~~~~~~~~~
- detect_search_intents(query_lower) -> dict
- apply_ui_tag_intents(intents, tags) -> dict
- translate_and_expand_multilingual(query_lower) -> list[str]
- is_negated(word, query_lower) -> bool
- is_preferred(word, query_lower) -> bool
- extract_preferred_brands(query_lower) -> list[str]
"""

import re
from functools import lru_cache

from .reference_loaders import (
    BRANDS, BRAND_MISSPELLINGS, NEGATIONS, PREFERENCES,
    MULTILINGUAL_MAP, INTENT_KEYWORDS,
)
from .utils import normalize_ui_tag

# ---------------------------------------------------------------------------
# Static keyword banks (multilingual, declared here to avoid polluting
# reference_loaders which is pure I/O).
# ---------------------------------------------------------------------------

_TAG_KEYWORDS: dict = {
    'gaming': [
        'game', 'gaming', 'gioc', 'videogioc', 'giocare', 'giochi', 'gioco',
        'fortnite', 'minecraft', 'cyberpunk', 'gta', 'cod', 'call of duty',
        'valorant', 'league of legends', 'lol', 'cs2', 'csgo', 'fps',
        'moba', 'rpg', 'mmo', 'esport', 'streamer', 'twitch', 'nvidia',
        'geforce', 'rtx', 'gtx', 'rx ', 'radeon', 'refresh rate',
        'hz', '144hz', '165hz', '240hz',
    ],
    'workstation': [
        'workstation', 'cad', '3d', 'rendering', 'render', 'sviluppo',
        'compile', 'compilazione', 'programmazione', 'code', 'coding',
        'developer', 'sviluppatore', 'blender', 'autocad', 'solidworks',
        'fusion 360', 'inventor', 'maya', 'houdini', 'unreal', 'unity',
        'ide', 'visual studio', 'xcode', 'virtual machine', 'vm',
        'docker', 'kubernetes', 'devops', 'backend', 'frontend',
        'full stack', 'data science', 'machine learning', 'deep learning',
        'neural network', 'ai train', 'artificial intel', 'pytorch',
        'tensorflow', 'keras', 'cuda', 'informatica',
        'intelligenza artificiale', 'inteligenza',
    ],
    'creative': [
        'grafica', 'video', 'videomont', 'montaggio', 'photoshop', 'premiere',
        'creative', 'creativ', 'edit', 'disegn', 'audio', 'design',
        'illustrator', 'after effects', 'lightroom', 'davinci', 'resolve',
        'final cut', 'logic pro', 'ableton', 'music production',
        'produzione musicale', 'fotografo', 'photographer', 'foto', 'photo',
        'color grading', 'motion graphic', 'animazione', 'animation',
        'content creator', 'youtuber', 'podcast',
    ],
    'office': [
        'office', 'ufficio', 'word', 'excel', 'scrivere', 'lavoro',
        'work', 'working', 'business', 'documenti', 'powerpoint', 'outlook',
        'teams', 'zoom', 'email', 'spreadsheet', 'presentazione',
        'riunioni', 'meeting', 'smartworking', 'smart working',
        'telelavoro', 'remote work', 'contabilità', 'accounting',
        'amministrazione', 'administration',
    ],
    'portability': [
        'batteria', 'leggero', 'portabile', 'viaggio', 'battery',
        'light', 'travel', 'portable', 'autonomia', 'lightweight',
        'compact', 'compatto', 'slim', 'thin', 'sottile',
        'pendolare', 'commute', 'zaino', 'backpack', 'aereo', 'flight',
        'mobilità', 'mobility', 'on the go', 'fuori casa',
        'tren', 'zug', 'mochila', 'reisen', 'viajo', 'viajar', 'voyage', 'bagaglio', 'sac à dos',
    ],
    'budget': [
        'economico', 'economica', 'risparmio', 'budget', 'low cost',
        'poca spesa', 'cheap', 'affordable', 'sotto i', 'meno di',
        'under', 'less than', 'entry level', 'entry-level',
        'conveniente', 'spendere poco', 'poco', 'prezzo basso',
        'costo basso', 'basso costo', 'inexpensive',
    ],
    'power': [
        'potente', 'prestazioni', 'veloce', 'massimo', 'premium',
        'top', 'potenza', 'high-end', 'fast', 'powerful', 'performance',
        'high performance', 'best', 'migliore', 'pro', 'ultra',
        'flagship', 'top di gamma', 'no compromessi', 'senza limiti',
        'massima potenza', 'fastest', 'top performance',
    ],
    'study': [
        'studio', 'studente', 'student', 'università', 'university',
        'scuola', 'school', 'college', 'tesi', 'thesis', 'appunti',
        'notes', 'lecture', 'lezione', 'homework',
    ],
    'media': [
        'netflix', 'streaming', 'film', 'movie', 'youtube', 'musica',
        'music', 'entertainment', 'intrattenimento', 'serie', 'show',
    ],
    'professional': [
        'professional', 'professionale', 'enterprise', 'corporate',
        'azienda', 'company', 'vPro', 'thinkpad', 'latitude', 'elitebook',
    ],
    'everyday': [
        'everyday', 'quotidiano', 'uso comune', 'uso quotidiano',
        'tuttofare', 'general', 'generico', 'basic', 'normale',
        'semplice', 'simple',
    ],
    'battery': [
        'batteria', 'autonomia', 'battery life', 'long battery',
        'lunga autonomia', 'tutto il giorno', 'all day', 'durata',
    ],
    'touchscreen': [
        'touchscreen', 'touch screen', 'touch', '2 in 1', '2-in-1',
        'convertible', 'convertibile', 'stylus', 'penna', 'tablet mode',
    ],
}

# Regex patterns that reliably signal "AI / ML study" intent
_AI_STUDY_PATTERNS = [
    r'machine\s*learning', r'deep\s*learning', r'neural\s*network',
    r'ai\s*train', r'train.*model', r'artificial\s*intel',
    r'data\s*science', r'computer\s*science', r'computer\s*sicence',
    r'informatica', r'intelligenza\s*artificiale', r'inteligenza\s*artiiciale',
    r'inteligencia\s*artificial', r'intelligence\s*artificielle',
    r'apprentissage\s*automatique', r'künstliche\s*intelligenz',
    r'maschinelles\s*lernen', r'pytorch', r'tensorflow', r'keras', r'cuda', r'gpu\s*train',
]

_TOUCHSCREEN_PATTERNS = [
    r'\btouch\s*screen\b', r'\btouchscreen\b', r'\btouch\b',
    r'\bstylus\b', r'\bstilo\b', r'\bpenna\b', r'\b2[\s\-]?in[\s\-]?1\b',
    r'\btwo[\s\-]?in[\s\-]?one\b', r'\bconvertible\b', r'\bconvertibile\b',
    r'\btavoletta\s*grafica\b', r'\btavoletta\b', r'\bipad\s*like\b',
    r'\bcome\s*un\s*ipad\b', r'\bflip\b', r'\b360\b', r'\btáctil\b',
    r'\bpantalla\s*tactil\b', r'\btactile\b', r'\bécran\s*tactile\b',
    r'\bberührungsbildschirm\b', r'\bzeichnen\b', r'\bdisegnare\b',
    r'\bdibujar\b', r'\bdessiner\b', r'\bdigital\s*art\b', r'\barte\s*digitale\b',
    r'\billustraz', r'\billustrat',
    r'\bipad\b', r'\bpen\b', r'\bpens\b', r'\bsketch\b', r'\ba\s*schermo\b',
    r'\ba\s*mano\s*libera\b', r'\bmano\s*libera\b',
]

# UI tag string → list of internal intent keys it activates
_UI_TAG_TO_INTENTS: dict = {
    'gaming':               ['gaming'],
    'dev cad':              ['workstation'],
    'dev & cad':            ['workstation'],
    'development':          ['workstation'],
    'coding':               ['workstation'],
    'design editing':       ['creative'],
    'design & editing':     ['creative'],
    'creative':             ['creative'],
    'office business':      ['office'],
    'office & business':    ['office'],
    'business':             ['office', 'professional'],
    'travel battery':       ['portability', 'battery'],
    'travel & battery':     ['portability', 'battery'],
    'battery life':         ['battery', 'portability'],
    'budget friendly':      ['budget'],
    'high performance':     ['power'],
    'study':                ['study'],
    'student':              ['study'],
    'university':           ['study'],
    'media entertainment':  ['media', 'everyday'],
    'media & entertainment':['media', 'everyday'],
    'touch 2 in 1':         ['touchscreen'],
    'touch & 2 in 1':       ['touchscreen'],
    'professional':         ['professional'],
    'everyday':             ['everyday'],
}

# Adversative conjunctions that cancel a preceding negation
_ADVERSATIVES = [
    r'\bbut\b', r'\bma\b', r'\bmais\b', r'\baber\b',
    r'\bperò\b', r'\bexcept\b', r'\btranne\b',
]


# ---------------------------------------------------------------------------
# Public helpers
# ---------------------------------------------------------------------------

def is_negated(word: str, query_lower: str) -> bool:
    """
    Return True if *word* appears in *query_lower* preceded by a negation
    pattern (and that negation is not itself cancelled by an adversative).
    """
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        prefix = query_lower[max(0, start_idx - 60):start_idx]

        for neg in NEGATIONS:
            neg_match = re.search(neg, prefix)
            if neg_match:
                intermediate = prefix[neg_match.end():]
                if any(re.search(adv, intermediate) for adv in _ADVERSATIVES):
                    continue
                return True

        # Trailing negation patterns (e.g. "apple vietato")
        suffix = query_lower[start_idx + len(word): start_idx + len(word) + 40]
        trailing_negations = [r'\bvietat', r'\besclus', r'\bforbidden\b', r'\bnot allowed\b']
        for t_neg in trailing_negations:
            if re.search(t_neg, suffix):
                intermediate = suffix[:re.search(t_neg, suffix).start()]
                if any(re.search(adv, intermediate) for adv in _ADVERSATIVES):
                    continue
                return True

    return False


def is_preferred(word: str, query_lower: str) -> bool:
    """Return True if *word* is preceded by a soft-preference expression."""
    for match in re.finditer(rf'\b{re.escape(word)}\b', query_lower):
        start_idx = match.start()
        prefix = query_lower[max(0, start_idx - 25):start_idx]
        if any(re.search(pref, prefix) for pref in PREFERENCES):
            return True
    return False


def extract_preferred_brands(query_lower: str) -> list:
    """Return brands that appear in the query as soft preferences (not hard requirements)."""
    preferred = []
    for b in BRANDS:
        if re.search(rf'\b{b}\b', query_lower) and is_preferred(b, query_lower):
            preferred.append(b)
    if re.search(r'\b(macbook|mac)\b', query_lower):
        if is_preferred('macbook', query_lower) or is_preferred('mac', query_lower):
            if 'apple' not in preferred:
                preferred.append('apple')
    return preferred


def translate_and_expand_multilingual(query_lower: str) -> list:
    """
    Return a list of canonical English terms found by matching any of their
    multilingual translations against *query_lower*.
    """
    expansions = []
    for eng_word, translations in MULTILINGUAL_MAP.items():
        if any(re.search(rf'\b{t}\b', query_lower) for t in translations):
            expansions.append(eng_word)
    return expansions


# Matched as whole words only: as prefixes they would fire on "ultrabook",
# "workstation" and "videogiochi".
_WHOLE_WORD_KEYWORDS = {'ultra', 'work', 'video'}


@lru_cache(maxsize=None)
def _keyword_pattern(keyword: str):
    """
    Regex for an intent keyword, anchored at the start of a word.

    Plain substring checks read "top" in "laptop" and "play" in "display".
    Keywords of 4+ letters may continue ("gioc" -> "giocare"), shorter ones only
    take a plural s, so "cod" does not match "code". Digits do not count as part
    of the word: "120hz" and "rtx4060" still match.
    """
    word = keyword.strip().lower()
    whole_word = len(word) <= 3 or word in _WHOLE_WORD_KEYWORDS
    end = r's?(?![^\W\d_])' if whole_word else ''
    return re.compile(rf'(?<![^\W\d_]){re.escape(word)}{end}')


def intent_position(tag: str, query_lower: str) -> int:
    """Where the intent is first mentioned; past the end if it only came from a UI tag."""
    kws = _TAG_KEYWORDS.get(tag, []) + INTENT_KEYWORDS.get(tag, [])
    hits = [m.start() for m in (_keyword_pattern(k).search(query_lower) for k in kws) if m]
    return min(hits, default=len(query_lower))


def detect_search_intents(query_lower: str) -> dict:
    """
    Derive a boolean intent dict from the free-text query.

    Returned keys: gaming, workstation, creative, study, portability,
    media, budget, office, professional, everyday, battery, power, touchscreen.
    """
    def _match(tag: str) -> bool:
        kws = _TAG_KEYWORDS.get(tag, []) + INTENT_KEYWORDS.get(tag, [])
        return any(_keyword_pattern(k).search(query_lower) for k in kws)

    intents = {
        'gaming':       _match('gaming'),
        'workstation':  _match('workstation') or 'workstation' in query_lower,
        'creative':     _match('creative'),
        'study':        _match('study'),
        'portability':  _match('portability'),
        'media':        _match('media'),
        'budget':       _match('budget'),
        'office':       _match('office'),
        'professional': _match('professional'),
        'everyday':     _match('everyday'),
        'battery':      _match('battery'),
        'power':        _match('power'),
        'touchscreen':  False,
    }

    intents['touchscreen'] = any(re.search(p, query_lower) for p in _TOUCHSCREEN_PATTERNS)

    is_ai_study  = intents['study'] and any(re.search(p, query_lower) for p in _AI_STUDY_PATTERNS)
    is_direct_ai = any(re.search(p, query_lower) for p in _AI_STUDY_PATTERNS)

    if is_ai_study or (is_direct_ai and not intents['gaming']):
        intents['power'] = True
        if not intents['gaming']:
            intents['workstation'] = True

    # "Dev & CAD" tag always wins over "Design & Editing" when both fire
    if intents['workstation']:
        intents['creative'] = False

    return intents


def apply_ui_tag_intents(intents: dict, tags: list) -> dict:
    """
    Merge UI-tag intent signals into *intents* (mutates and returns it).
    'Dev & CAD' (workstation) overrides 'Design & Editing' (creative).
    """
    for raw_tag in (tags or []):
        normalized = normalize_ui_tag(raw_tag)
        for tag_key, intent_names in _UI_TAG_TO_INTENTS.items():
            if tag_key in normalized:
                for intent_name in intent_names:
                    if intent_name in intents:
                        intents[intent_name] = True

    if intents.get('workstation'):
        intents['creative'] = False

    return intents
