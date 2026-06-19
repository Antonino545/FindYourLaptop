"""
explanations.py
---------------
Generates human-readable MatchReasons and Tradeoffs for each search result.

The ``build_match_explanations`` function is called row-by-row via
``df.apply(...)`` and returns a ``pd.Series`` with two keys:
  - 'MatchReasons'  (list[str], up to 4 items)
  - 'Tradeoffs'     (list[str], up to 2 items)

All user-facing strings are keyed through ``_T`` so that adding a new
language requires only a single new entry in ``_TRANSLATIONS``.

Supported language codes: 'en', 'it', 'es', 'fr', 'de'
Default / fallback: 'en'
"""

import re
import pandas as pd

# ---------------------------------------------------------------------------
# Translation table
# Each key maps to a dict of {lang_code: translated_string}.
# Use {var} placeholders where dynamic values are interpolated.
# ---------------------------------------------------------------------------

_TRANSLATIONS: dict[str, dict[str, str]] = {

    # ── Budget match ─────────────────────────────────────────────────────────
    "budget_match": {
        "en": "Within your stated budget (€{price} / €{max})",
        "it": "Rientra nel tuo budget (€{price} / €{max})",
        "es": "Dentro de tu presupuesto (€{price} / €{max})",
        "fr": "Dans votre budget (€{price} / €{max})",
        "de": "Im angegebenen Budget (€{price} / €{max})",
    },

    # ── Gaming reasons ───────────────────────────────────────────────────────
    "gaming_dedicated_gpu": {
        "en": "Dedicated GPU for gaming workloads",
        "it": "GPU dedicata per i carichi di lavoro gaming",
        "es": "GPU dedicada para cargas de trabajo de juego",
        "fr": "GPU dédié pour les charges de travail gaming",
        "de": "Dedizierte GPU für Gaming-Workloads",
    },
    "gaming_ram": {
        "en": "16 GB+ RAM for smoother games and multitasking",
        "it": "RAM da 16 GB+ per giochi più fluidi e multitasking",
        "es": "16 GB+ de RAM para juegos más fluidos y multitarea",
        "fr": "16 Go+ de RAM pour des jeux plus fluides et le multitâche",
        "de": "16 GB+ RAM für flüssigeres Gaming und Multitasking",
    },
    "gaming_no_dedicated_gpu": {
        "en": "Integrated graphics can limit gaming performance",
        "it": "La grafica integrata può limitare le prestazioni gaming",
        "es": "Los gráficos integrados pueden limitar el rendimiento en juegos",
        "fr": "Les graphiques intégrés peuvent limiter les performances de jeu",
        "de": "Integrierte Grafik kann die Gaming-Leistung einschränken",
    },

    # ── Creative / Workstation reasons ───────────────────────────────────────
    "creative_ram": {
        "en": "Enough RAM for heavier creative or development work",
        "it": "RAM sufficiente per lavori creativi o di sviluppo intensi",
        "es": "RAM suficiente para trabajo creativo o de desarrollo intensivo",
        "fr": "RAM suffisante pour les travaux créatifs ou de développement intensifs",
        "de": "Ausreichend RAM für anspruchsvolle Kreativ- oder Entwicklungsarbeit",
    },
    "creative_ram_tight": {
        "en": "RAM may feel tight for heavy multitasking",
        "it": "La RAM potrebbe essere limitata per il multitasking intenso",
        "es": "La RAM puede ser insuficiente para la multitarea intensiva",
        "fr": "La RAM pourrait sembler insuffisante pour le multitâche intensif",
        "de": "RAM könnte für intensives Multitasking eng werden",
    },
    "creative_dedicated_gpu": {
        "en": "Dedicated graphics help with rendering and GPU tasks",
        "it": "La grafica dedicata aiuta con il rendering e le attività GPU",
        "es": "Los gráficos dedicados ayudan con el renderizado y las tareas GPU",
        "fr": "Le GPU dédié aide pour le rendu et les tâches graphiques",
        "de": "Dedizierte Grafik hilft beim Rendering und GPU-Aufgaben",
    },
    "creative_no_dedicated_gpu": {
        "en": "No dedicated GPU for demanding visual workloads",
        "it": "Nessuna GPU dedicata per carichi visivi intensi",
        "es": "Sin GPU dedicada para cargas de trabajo visuales exigentes",
        "fr": "Pas de GPU dédié pour les charges de travail visuelles intensives",
        "de": "Keine dedizierte GPU für anspruchsvolle visuelle Workloads",
    },
    "creative_performance_cpu": {
        "en": "Performance-class processor",
        "it": "Processore di classe performance",
        "es": "Procesador de clase rendimiento",
        "fr": "Processeur de classe performance",
        "de": "Prozessor der Performance-Klasse",
    },

    # ── Study / Office / Everyday reasons ───────────────────────────────────
    "study_ram": {
        "en": "Good baseline RAM for daily productivity",
        "it": "RAM base ottima per la produttività quotidiana",
        "es": "RAM base adecuada para la productividad diaria",
        "fr": "Bonne RAM de base pour la productivité quotidienne",
        "de": "Gute Basis-RAM für tägliche Produktivität",
    },
    "study_price": {
        "en": "Reasonable price for school or office use",
        "it": "Prezzo ragionevole per uso scolastico o d'ufficio",
        "es": "Precio razonable para uso escolar o de oficina",
        "fr": "Prix raisonnable pour un usage scolaire ou bureautique",
        "de": "Vernünftiger Preis für Schul- oder Büronutzung",
    },

    # ── Portability / Battery reasons ────────────────────────────────────────
    "portability_light": {
        "en": "Light enough to carry often",
        "it": "Abbastanza leggero da portare ogni giorno",
        "es": "Suficientemente ligero para llevar a diario",
        "fr": "Assez léger pour être transporté souvent",
        "de": "Leicht genug für häufiges Mitnehmen",
    },
    "portability_too_heavy": {
        "en": "Heavier than ideal for daily travel",
        "it": "Più pesante del consigliato per i viaggi quotidiani",
        "es": "Más pesado de lo ideal para viajar a diario",
        "fr": "Plus lourd qu'idéal pour les déplacements quotidiens",
        "de": "Schwerer als ideal für tägliches Reisen",
    },
    "portability_compact_screen": {
        "en": "Compact screen size for portability",
        "it": "Dimensione dello schermo compatta per la portabilità",
        "es": "Tamaño de pantalla compacto para mayor portabilidad",
        "fr": "Taille d'écran compacte pour la portabilité",
        "de": "Kompakte Bildschirmgröße für Mobilität",
    },
    "portability_efficient_cpu": {
        "en": "Efficient processor family for battery life",
        "it": "Famiglia di processori efficiente per l'autonomia",
        "es": "Familia de procesadores eficiente para la duración de la batería",
        "fr": "Famille de processeurs efficace pour l'autonomie",
        "de": "Effiziente Prozessorfamilie für die Akkulaufzeit",
    },
    "portability_hungry_cpu": {
        "en": "High-power CPU may reduce battery life",
        "it": "La CPU ad alte prestazioni può ridurre l'autonomia",
        "es": "La CPU de alto consumo puede reducir la duración de la batería",
        "fr": "Le processeur haute performance peut réduire l'autonomie",
        "de": "Leistungsstarke CPU kann die Akkulaufzeit verringern",
    },

    # ── Touchscreen reasons ──────────────────────────────────────────────────
    "touchscreen_match": {
        "en": "Matches the touchscreen or 2-in-1 request",
        "it": "Soddisfa la richiesta di touchscreen o 2 in 1",
        "es": "Cumple con la solicitud de pantalla táctil o 2 en 1",
        "fr": "Correspond à la demande d'écran tactile ou 2-en-1",
        "de": "Entspricht der Anforderung für Touchscreen oder 2-in-1",
    },
    "touchscreen_no_match": {
        "en": "Does not appear to be touchscreen",
        "it": "Non sembra avere uno schermo touch",
        "es": "No parece ser una pantalla táctil",
        "fr": "Ne semble pas avoir d'écran tactile",
        "de": "Scheint kein Touchscreen zu sein",
    },

    # ── Brand / OS match reasons ─────────────────────────────────────────────
    "brand_match": {
        "en": "Matches requested brand: {brand}",
        "it": "Corrisponde al brand richiesto: {brand}",
        "es": "Coincide con la marca solicitada: {brand}",
        "fr": "Correspond à la marque demandée : {brand}",
        "de": "Entspricht der gewünschten Marke: {brand}",
    },
    "os_windows": {
        "en": "Matches the requested Windows preference",
        "it": "Soddisfa la preferenza per Windows",
        "es": "Cumple con la preferencia de Windows solicitada",
        "fr": "Correspond à la préférence Windows demandée",
        "de": "Entspricht der gewünschten Windows-Präferenz",
    },
    "os_mac": {
        "en": "Matches the requested Apple/macOS preference",
        "it": "Soddisfa la preferenza per Apple/macOS",
        "es": "Cumple con la preferencia de Apple/macOS solicitada",
        "fr": "Correspond à la préférence Apple/macOS demandée",
        "de": "Entspricht der gewünschten Apple/macOS-Präferenz",
    },

    # ── Semantic fallback reasons ────────────────────────────────────────────
    "semantic_strong": {
        "en": "Strong semantic match for your description",
        "it": "Ottima corrispondenza semantica con la tua descrizione",
        "es": "Fuerte coincidencia semántica con tu descripción",
        "fr": "Forte correspondance sémantique avec votre description",
        "de": "Starke semantische Übereinstimmung mit Ihrer Beschreibung",
    },
    "semantic_decent": {
        "en": "Decent semantic match for your description",
        "it": "Buona corrispondenza semantica con la tua descrizione",
        "es": "Buena coincidencia semántica con tu descripción",
        "fr": "Bonne correspondance sémantique avec votre description",
        "de": "Gute semantische Übereinstimmung mit Ihrer Beschreibung",
    },
    "fallback_specs": {
        "en": "Balanced baseline specs",
        "it": "Specifiche base bilanciate",
        "es": "Especificaciones base equilibradas",
        "fr": "Caractéristiques de base équilibrées",
        "de": "Ausgewogene Basis-Specs",
    },
    "fallback_price": {
        "en": "Available with a listed price",
        "it": "Disponibile con un prezzo indicato",
        "es": "Disponible con un precio indicado",
        "fr": "Disponible avec un prix affiché",
        "de": "Mit einem angegebenen Preis verfügbar",
    },
}

_SUPPORTED_LANGUAGES = {"en", "it", "es", "fr", "de"}


def _t(key: str, lang: str, **kwargs) -> str:
    """
    Look up *key* in the translation table for *lang* (fallback: 'en'),
    then interpolate any *kwargs* placeholders.
    """
    lang = lang if lang in _SUPPORTED_LANGUAGES else "en"
    template = _TRANSLATIONS.get(key, {}).get(lang) or _TRANSLATIONS.get(key, {}).get("en", key)
    return template.format(**kwargs) if kwargs else template


# ---------------------------------------------------------------------------
# Budget regex (shared with filters.py to avoid duplication)
# ---------------------------------------------------------------------------

_BUDGET_RE = re.compile(
    r'\b(?:under|less than|max|massimo|sotto|sotto i|budget|budget di|'
    r'menos de|máximo|presupuesto|presupuesto de|moins de|maximum|'
    r'budget de|sous|unter|weniger als|maximal|budget von)'
    r'\s*(?:€|\$)?\s*(\d+)\b'
)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def build_match_explanations(
    row: pd.Series,
    intents: dict,
    query_lower: str,
    lang: str = "en",
) -> pd.Series:
    """
    Build up to 4 MatchReasons and 2 Tradeoffs for a single result row.

    Parameters
    ----------
    row         : one row from the results DataFrame
    intents     : dict of boolean intent flags (from intent_detection)
    query_lower : normalised query string
    lang        : ISO 639-1 language code ('en', 'it', 'es', 'fr', 'de')

    Returns
    -------
    pd.Series with keys 'MatchReasons' and 'Tradeoffs'
    """
    reasons:   list[str] = []
    tradeoffs: list[str] = []

    def add_reason(key: str, **kwargs):
        text = _t(key, lang, **kwargs)
        if text not in reasons and len(reasons) < 4:
            reasons.append(text)

    def add_tradeoff(key: str, **kwargs):
        text = _t(key, lang, **kwargs)
        if text not in tradeoffs and len(tradeoffs) < 2:
            tradeoffs.append(text)

    # ── Parse numeric fields ─────────────────────────────────────────────────
    ram    = pd.to_numeric(pd.Series([row.get('RAM', 0)]),    errors='coerce').fillna(0).iloc[0]
    price  = pd.to_numeric(pd.Series([row.get('Price', 0)]),  errors='coerce').fillna(0).iloc[0]
    weight = pd.to_numeric(pd.Series([row.get('ItemWeightKg', 0)]), errors='coerce').fillna(0).iloc[0]
    screen = pd.to_numeric(pd.Series([row.get('ScreenSize', 0)]),   errors='coerce').fillna(0).iloc[0]
    cpu    = str(row.get('CPU', '')).lower()
    gpu    = str(row.get('GPU', '')).lower()
    os_val = str(row.get('OS', '')).lower()
    brand  = str(row.get('Brand', '')).strip()

    dedicated    = bool(row.get('DedicatedGPU', False))
    touchscreen  = bool(row.get('Touchscreen', False))
    convertible  = bool(row.get('Convertible', False))

    # ── Budget match ─────────────────────────────────────────────────────────
    budget_match = _BUDGET_RE.search(query_lower)
    if budget_match and price > 0:
        max_price = float(budget_match.group(1))
        if price <= max_price:
            add_reason("budget_match", price=int(price), max=int(max_price))

    # ── Gaming ───────────────────────────────────────────────────────────────
    if intents.get('gaming'):
        if dedicated:
            add_reason("gaming_dedicated_gpu")
        else:
            add_tradeoff("gaming_no_dedicated_gpu")
        if ram >= 16:
            add_reason("gaming_ram")

    # ── Creative / Workstation / Power ──────────────────────────────────────
    if intents.get('workstation') or intents.get('creative') or intents.get('power'):
        if ram >= 16:
            add_reason("creative_ram")
        else:
            add_tradeoff("creative_ram_tight")
        if dedicated:
            add_reason("creative_dedicated_gpu")
        elif intents.get('power') or intents.get('creative'):
            # Only add dedicated GPU tradeoff if user is NOT looking for everyday/study/office/budget/portable laptops
            is_light_or_budget = (
                intents.get('everyday') or
                intents.get('study') or
                intents.get('office') or
                intents.get('budget') or
                intents.get('portability') or
                intents.get('battery')
            )
            if not is_light_or_budget:
                add_tradeoff("creative_no_dedicated_gpu")
        if re.search(r'i7|i9|r7|r9|ultra|m[1234]', cpu):
            add_reason("creative_performance_cpu")

    # ── Study / Office / Everyday ────────────────────────────────────────────
    if intents.get('study') or intents.get('office') or intents.get('everyday'):
        if ram >= 8:
            add_reason("study_ram")
        if 0 < price <= 900:
            add_reason("study_price")

    # ── Portability / Battery ────────────────────────────────────────────────
    if intents.get('portability') or intents.get('battery'):
        if 0 < weight <= 1.5:
            add_reason("portability_light")
        elif weight > 1.8:
            add_tradeoff("portability_too_heavy")
        if screen and screen <= 14.5:
            add_reason("portability_compact_screen")
        if re.search(r'm1|m2|m3|m4|snapdragon|u\b', cpu):
            add_reason("portability_efficient_cpu")
        if re.search(r'hx\b|h\b|i9|ryzen\s*9|r9', cpu):
            add_tradeoff("portability_hungry_cpu")

    # ── Touchscreen ──────────────────────────────────────────────────────────
    if intents.get('touchscreen'):
        if touchscreen or convertible:
            add_reason("touchscreen_match")
        else:
            add_tradeoff("touchscreen_no_match")

    # ── Brand / OS preference ────────────────────────────────────────────────
    if brand and brand.lower() in query_lower:
        add_reason("brand_match", brand=brand)

    if 'windows' in query_lower and 'windows' in os_val:
        add_reason("os_windows")
    elif re.search(r'\b(mac|macbook|macos)\b', query_lower) and (
        'mac' in os_val or brand.lower() == 'apple'
    ):
        add_reason("os_mac")

    # ── Semantic fallback (when nothing more specific matched) ───────────────
    if not reasons:
        score = float(row.get('Score', 0) or 0)
        if score >= 75:
            add_reason("semantic_strong")
        elif score >= 50:
            add_reason("semantic_decent")
        if ram >= 8:
            add_reason("fallback_specs")
        if price > 0:
            add_reason("fallback_price")

    return pd.Series({'MatchReasons': reasons, 'Tradeoffs': tradeoffs})
