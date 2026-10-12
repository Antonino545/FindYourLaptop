import type { Language } from '../context/LanguageContext';

export interface ExplanationTranslationItem {
    en: string;
    it: string;
    es: string;
    fr: string;
    de: string;
}

export const STATIC_EXPLANATIONS: Record<string, ExplanationTranslationItem> = {
    gaming_dedicated_gpu: {
        en: "Dedicated GPU for gaming workloads",
        it: "GPU dedicata per i carichi di lavoro gaming",
        es: "GPU dedicada para cargas de trabajo de juego",
        fr: "GPU dédié pour les charges de travail gaming",
        de: "Dedizierte GPU für Gaming-Workloads",
    },
    gaming_ram: {
        en: "16 GB+ RAM for smoother games and multitasking",
        it: "RAM da 16 GB+ per giochi più fluidi e multitasking",
        es: "16 GB+ de RAM para juegos más fluidos y multitarea",
        fr: "16 Go+ de RAM pour des jeux plus fluides et le multitâche",
        de: "16 GB+ RAM für flüssigeres Gaming und Multitasking",
    },
    gaming_no_dedicated_gpu: {
        en: "Integrated graphics can limit gaming performance",
        it: "La grafica integrata può limitare le prestazioni gaming",
        es: "Los gráficos integrados pueden limitar el rendimiento en juegos",
        fr: "Les graphiques intégrés peuvent limiter les performances de jeu",
        de: "Integrierte Grafik kann die Gaming-Leistung einschränken",
    },
    creative_ram: {
        en: "Enough RAM for heavier creative or development work",
        it: "RAM sufficiente per lavori creativi o di sviluppo intensi",
        es: "RAM suficiente para trabajo creativo o de desarrollo intensivo",
        fr: "RAM suffisante pour les travaux créatifs ou de développement intensifs",
        de: "Ausreichend RAM für anspruchsvolle Kreativ- oder Entwicklungsarbeit",
    },
    creative_ram_tight: {
        en: "RAM may feel tight for heavy multitasking",
        it: "La RAM potrebbe essere limitata per il multitasking intenso",
        es: "La RAM puede ser insuficiente para la multitarea intensiva",
        fr: "La RAM pourrait sembler insuffisante pour le multitâche intensif",
        de: "RAM könnte für intensives Multitasking eng werden",
    },
    creative_dedicated_gpu: {
        en: "Dedicated graphics help with rendering and GPU tasks",
        it: "La grafica dedicata aiuta con il rendering e le attività GPU",
        es: "Los gráficos dedicados ayudan con el renderizado y las tareas GPU",
        fr: "Le GPU dédié aide pour le rendu et les tâches graphiques",
        de: "Dedizierte Grafik hilft beim Rendering und GPU-Aufgaben",
    },
    creative_no_dedicated_gpu: {
        en: "No dedicated GPU for demanding visual workloads",
        it: "Nessuna GPU dedicata per carichi visivi intensi",
        es: "Sin GPU dedicada para cargas de trabajo visuales exigentes",
        fr: "Pas de GPU dédié pour les charges de travail visuelles intensives",
        de: "Keine dedizierte GPU für anspruchsvolle visuelle Workloads",
    },
    creative_performance_cpu: {
        en: "Performance-class processor",
        it: "Processore di classe performance",
        es: "Procesador de clase rendimiento",
        fr: "Processeur de classe performance",
        de: "Prozessor der Performance-Klasse",
    },
    study_ram: {
        en: "Good baseline RAM for daily productivity",
        it: "RAM base ottima per la produttività quotidiana",
        es: "RAM base adecuada para la productividad diaria",
        fr: "Bonne RAM de base pour la productivité quotidienne",
        de: "Gute Basis-RAM für tägliche Produktivität",
    },
    study_price: {
        en: "Reasonable price for school or office use",
        it: "Prezzo ragionevole per uso scolastico o d'ufficio",
        es: "Prezzo ragionevole per uso scolastico o d'ufficio",
        fr: "Prix raisonnable pour un usage scolaire ou bureautique",
        de: "Vernünftiger Preis für Schul- oder Büronutzung",
    },
    portability_light: {
        en: "Light enough to carry often",
        it: "Abbastanza leggero da portare ogni giorno",
        es: "Suficientemente ligero para llevar a diario",
        fr: "Assez léger pour être transporté souvent",
        de: "Leicht genug für häufiges Mitnehmen",
    },
    portability_too_heavy: {
        en: "Heavier than ideal for daily travel",
        it: "Più pesante del consigliato per i viaggi quotidiani",
        es: "Más pesado de lo ideal para viajar a diario",
        fr: "Plus lourd qu'idéal pour les déplacements quotidiens",
        de: "Schwerer als ideal für tägliches Reisen",
    },
    portability_compact_screen: {
        en: "Compact screen size for portability",
        it: "Dimensione dello schermo compatta per la portabilità",
        es: "Tamaño de pantalla compacto para mayor portabilidad",
        fr: "Taille d'écran compacte pour la portabilité",
        de: "Kompakte Bildschirmgröße für Mobilität",
    },
    portability_efficient_cpu: {
        en: "Efficient processor family for battery life",
        it: "Famiglia di processori efficiente per l'autonomia",
        es: "Familia de procesadores eficiente para la duración de la batería",
        fr: "Famille de processeurs efficace pour l'autonomie",
        de: "Effiziente Prozessorfamilie für die Akkulaufzeit",
    },
    portability_hungry_cpu: {
        en: "High-power CPU may reduce battery life",
        it: "La CPU ad alte prestazioni può ridurre l'autonomia",
        es: "La CPU de alto consumo puede reducir la duración de la batería",
        fr: "Le processeur haute performance peut réduire l'autonomie",
        de: "Leistungsstarke CPU kann die Akkulaufzeit verringern",
    },
    touchscreen_match: {
        en: "Matches the touchscreen or 2-in-1 request",
        it: "Soddisfa la richiesta di touchscreen o 2 in 1",
        es: "Cumple con la solicitud de pantalla táctil o 2 en 1",
        fr: "Correspond à la demande d'écran tactile ou 2-en-1",
        de: "Entspricht der Anforderung für Touchscreen oder 2-in-1",
    },
    touchscreen_no_match: {
        en: "Does not appear to be touchscreen",
        it: "Non sembra avere uno schermo touch",
        es: "No parece ser una pantalla táctil",
        fr: "Ne semble pas avoir d'écran tactile",
        de: "Scheint kein Touchscreen zu sein",
    },
    os_windows: {
        en: "Matches the requested Windows preference",
        it: "Soddisfa la preferenza per Windows",
        es: "Cumple con la preferencia de Windows solicitada",
        fr: "Correspond à la préférence Windows demandée",
        de: "Entspricht der gewünschten Windows-Präferenz",
    },
    os_mac: {
        "en": "Matches the requested Apple/macOS preference",
        "it": "Soddisfa la preferenza per Apple/macOS",
        "es": "Cumple con la preferencia de Apple/macOS solicitada",
        "fr": "Correspond à la préférence Apple/macOS demandée",
        "de": "Entspricht der gewünschten Apple/macOS-Präferenz",
    },
    semantic_strong: {
        en: "Strong semantic match for your description",
        it: "Ottima corrispondenza semantica con la tua descrizione",
        es: "Fuerte coincidencia semántica con tu descripción",
        fr: "Forte correspondance sémantique avec votre description",
        de: "Starke semantische Übereinstimmung mit Ihrer Beschreibung",
    },
    semantic_decent: {
        en: "Decent semantic match for your description",
        it: "Buona corrispondenza semantica con la tua descrizione",
        es: "Buena coincidencia semántica con tu descrizione",
        fr: "Bonne correspondance sémantique avec votre description",
        de: "Gute semantische Übereinstimmung mit Ihrer Beschreibung",
    },
    fallback_specs: {
        en: "Balanced baseline specs",
        it: "Specifiche base bilanciate",
        es: "Especificaciones base equilibradas",
        fr: "Caractéristiques de base équilibrées",
        de: "Ausgewogene Basis-Specs",
    },
    fallback_price: {
        en: "Available with a listed price",
        it: "Disponibile con un prezzo indicato",
        es: "Disponible con un precio indicado",
        fr: "Disponible avec un prix affiché",
        de: "Mit einem angegebenen Preis verfügbar",
    },
};

const BUDGET_TEMPLATES: Record<Language, (price: string, max: string) => string> = {
    en: (price, max) => `Within your stated budget (€${price} / €${max})`,
    it: (price, max) => `Rientra nel tuo budget (€${price} / €${max})`,
    es: (price, max) => `Dentro de tu presupuesto (€${price} / €${max})`,
    fr: (price, max) => `Dans votre budget (€${price} / €${max})`,
    de: (price, max) => `Im angegebenen Budget (€${price} / €${max})`,
};

const BRAND_TEMPLATES: Record<Language, (brand: string) => string> = {
    en: (brand) => `Matches requested brand: ${brand}`,
    it: (brand) => `Corrisponde al brand richiesto: ${brand}`,
    es: (brand) => `Coincide con la marca solicitada: ${brand}`,
    fr: (brand) => `Correspond à la marque demandée : ${brand}`,
    de: (brand) => `Entspricht der gewünschten Marke: ${brand}`,
};

// Map each known static phrase to its key
const PHRASE_TO_KEY = new Map<string, string>();
for (const [key, translations] of Object.entries(STATIC_EXPLANATIONS)) {
    for (const phrase of Object.values(translations)) {
        PHRASE_TO_KEY.set(phrase.trim().toLowerCase(), key);
    }
}

const BUDGET_REGEX = /^(?:Within your stated budget|Rientra nel tuo budget|Dentro de tu presupuesto|Dans votre budget|Im angegebenen Budget)\s*\(€(\d+)\s*\/\s*€(\d+)\)$/i;
const BRAND_REGEX = /^(?:Matches requested brand:|Corrisponde al brand richiesto:|Coincide con la marca solicitada:|Correspond à la marque demandée\s*:|Entspricht der gewünschten Marke:)\s*(.+)$/i;

/**
 * Translates a match reason or tradeoff string into the target language.
 * If the string does not match any known template, it is returned unchanged.
 */
export function translateExplanation(text: string, targetLanguage: Language | string): string {
    if (!text || typeof text !== 'string') return text;
    const lang = (['it', 'en', 'es', 'fr', 'de'].includes(targetLanguage) ? targetLanguage : 'it') as Language;
    const trimmed = text.trim();

    // 1. Budget template check
    const budgetMatch = trimmed.match(BUDGET_REGEX);
    if (budgetMatch) {
        const [, price, max] = budgetMatch;
        return BUDGET_TEMPLATES[lang](price, max);
    }

    // 2. Brand template check
    const brandMatch = trimmed.match(BRAND_REGEX);
    if (brandMatch) {
        const [, brand] = brandMatch;
        return BRAND_TEMPLATES[lang](brand);
    }

    // 3. Static translation lookup
    const key = PHRASE_TO_KEY.get(trimmed.toLowerCase());
    if (key && STATIC_EXPLANATIONS[key]) {
        return STATIC_EXPLANATIONS[key][lang] || trimmed;
    }

    return trimmed;
}
