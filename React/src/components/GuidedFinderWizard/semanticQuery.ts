import Fuse from 'fuse.js';

// ============================================================================
// TYPES DEFINITIONS
// ============================================================================
export interface DetectedTag {
    label: string;
    color: string;
}

export interface WizardFilters {
    os: string;
    ram: string;
    storage: string;
    processor: string;
    brand: string;
    gpuType: string;
}

interface TagMapping {
    label: string;
    color: string;
    keywords: string[];
}

interface FilterMapping {
    field: keyof WizardFilters;
    value: string;
    keywords: string[];
}

const stripTagEmoji = (label: string) => label.replace(/[^\p{L}\p{N}&+\s-]/gu, '').trim();

// ============================================================================
// 1. SEMANTIC DICTIONARIES (Multi-lingual)
// ============================================================================
const tagDictionary: TagMapping[] = [
    {
        label: '🎮 Gaming',
        color: 'bg-[#f38ba8]/15 text-[#f38ba8] border-[#f38ba8]/30',
        keywords: ['gaming', 'giocare', 'videogiochi', 'fortnite', 'minecraft', 'cyberpunk', 'playstation', 'steam', 'jugar', 'jeux', 'jouer', 'spielen', 'jogar', 'jogos']
    },
    {
        label: '💻 Dev & CAD',
        color: 'bg-[#a6e3a1]/15 text-[#a6e3a1] border-[#a6e3a1]/30',
        keywords: ['workstation', 'rendering', 'sviluppo', 'compile', 'compilazione', 'programmazione', 'coding', 'develop', 'development', 'software', 'matlab', 'python', 'docker', 'programar', 'desarrollo', 'développement', 'programmieren', 'desenvolvimento', 'desenvolvedor', 'backend', 'frontend', 'fullstack', 'github', 'vscode', 'intellij']
    },
    {
        label: '🎨 Design & Editing',
        color: 'bg-[#cba6f7]/15 text-[#cba6f7] border-[#cba6f7]/30',
        keywords: ['grafica', 'graphic design', 'video', 'video editing', 'montaggio', 'photoshop', 'premiere', 'creative', 'editing', 'disegnare', 'musica', 'illustrator', 'indesign', 'diseño', 'dessin', 'disegno', 'zeichnen', 'edicion', 'édition', 'bearbeitung', 'edição', 'da vinci', 'lightroom', 'blender']
    },
    {
        label: '📁 Office & Business',
        color: 'bg-[#89b4fa]/15 text-[#89b4fa] border-[#89b4fa]/30',
        keywords: ['office', 'ufficio', 'excel', 'scrivere', 'lavoro', 'business', 'documenti', 'oficina', 'trabajo', 'bureau', 'travail', 'arbeit', 'escritorio', 'trabalho', 'documentos', 'powerpoint', 'escribir', 'écrire', 'schreiben', 'escrever']
    },
    {
        label: '🎓 Study',
        color: 'bg-[#94e2d5]/15 text-[#94e2d5] border-[#94e2d5]/30',
        keywords: ['studio', 'studente', 'student', 'università', 'university', 'scuola', 'school', 'college', 'tesi', 'thesis', 'appunti', 'lezione', 'lecture', 'homework', 'estudio', 'estudiante', 'universidad', 'colegio', 'deberes', 'tarea', 'etude', 'étudiant', 'université', 'devoirs', 'studium', 'studieren', 'schule', 'hausaufgaben', 'universidade', 'lição']
    },
    {
        label: '🔋 Travel & Battery',
        color: 'bg-[#89dceb]/15 text-[#89dceb] border-[#89dceb]/30',
        keywords: ['batteria', 'leggero', 'portabile', 'viaggio', 'battery', 'travel', 'portable', 'autonomia', 'sottile', 'bateria', 'ligero', 'viaje', 'portátil', 'léger', 'voyage', 'reise', 'leicht', 'tragbar', 'akku', 'viagem']
    },
    {
        label: '🎬 Media & Entertainment',
        color: 'bg-[#f5c2e7]/15 text-[#f5c2e7] border-[#f5c2e7]/30',
        keywords: ['netflix', 'streaming', 'movie', 'youtube', 'entertainment', 'intrattenimento', 'serie', 'videochiamate', 'pelicula', 'unterhaltung', 'entretenimiento', 'divertimento']
    },
    {
        label: '🏷️ Budget Friendly',
        color: 'bg-[#fab387]/15 text-[#fab387] border-[#fab387]/30',
        keywords: ['economico', 'economica', 'risparmio', 'budget', 'lowcost', 'poca spesa', 'cheap', 'affordable', 'barato', 'pascher', 'günstig', 'billig', 'oferta', 'desconto']
    },
    {
        label: '🚀 High Performance',
        color: 'bg-[#f9e2af]/15 text-[#f9e2af] border-[#f9e2af]/30',
        keywords: ['potente', 'prestazioni', 'veloce', 'massimo', 'premium', 'potenza', 'high-end', 'beast', 'monster', 'potencia', 'rendimiento', 'rapido', 'performer', 'puissant', 'leistung', 'schnell', 'desempenho', 'high performance', 'performance', 'high end']
    },
    {
        label: '✍️ Touch & 2-in-1',
        color: 'bg-[#eba0ac]/15 text-[#eba0ac] border-[#eba0ac]/30',
        keywords: ['touchscreen', 'convertible', 'convertibile', 'stylus', 'penna', 'tablet', 'flip', '360', 'táctil', 'tactile', 'lápiz', 'stylet', 'stift', 'caneta', 'telatouch']
    },
    {
        label: '💼 Professional',
        color: 'bg-[#b4befe]/15 text-[#b4befe] border-[#b4befe]/30',
        keywords: ['professional', 'professionale', 'enterprise', 'corporate', 'azienda', 'company', 'thinkpad', 'latitude', 'elitebook', 'profesional', 'empresa', 'professionnel', 'unternehmen', 'firma']
    },
    {
        label: '☕ Everyday',
        color: 'bg-[#cdd6f4]/15 text-[#cdd6f4] border-[#cdd6f4]/30',
        keywords: ['everyday', 'quotidiano', 'uso comune', 'uso quotidiano', 'tuttofare', 'generico', 'semplice', 'simple', 'browser', 'diario', 'cotidiano', 'tous les jours', 'alltag', 'täglich', 'diaadia', 'navegar']
    }
];

const filterDictionary: FilterMapping[] = [
    { field: 'os', value: 'windows', keywords: ['windows', 'win11', 'win10'] },
    { field: 'os', value: 'Mac-os', keywords: ['macos', 'apple', 'macbook'] },
    { field: 'os', value: 'Chrome-os', keywords: ['chromebook', 'chromeos'] },
    { field: 'processor', value: 'i3', keywords: ['core i3'] },
    { field: 'processor', value: 'i5', keywords: ['core i5'] },
    { field: 'processor', value: 'i7', keywords: ['core i7'] },
    { field: 'processor', value: 'i9', keywords: ['core i9'] },
    { field: 'processor', value: 'ryzen3', keywords: ['ryzen 3'] },
    { field: 'processor', value: 'ryzen5', keywords: ['ryzen 5'] },
    { field: 'processor', value: 'ryzen7', keywords: ['ryzen 7'] },
    { field: 'processor', value: 'ryzen9', keywords: ['ryzen 9'] },
    { field: 'gpuType', value: 'dedicated', keywords: ['dedicata', 'dedicated', 'nvidia', 'rtx', 'gtx', 'radeon', 'dédiée', 'dediziert', 'dedicada'] },
    { field: 'gpuType', value: 'integrated', keywords: ['integrata', 'integrated', 'iris', 'uhd', 'intel graphics', 'intégrée', 'integriert', 'integrada'] }
];

const tagPriority = new Map<string, number>([
    ['🎮 Gaming', 0],
    ['💻 Dev & CAD', 1],
    ['🎨 Design & Editing', 2],
    ['📁 Office & Business', 3],
    ['🎓 Study', 4],
    ['🔋 Travel & Battery', 5],
    ['🎬 Media & Entertainment', 6],
    ['🏷️ Budget Friendly', 7],
    ['🚀 High Performance', 8],
    ['✍️ Touch & 2-in-1', 9],
    ['💼 Professional', 10],
    ['☕ Everyday', 11]
]);

const brands = ['acer', 'apple', 'asus', 'dell', 'gigabyte', 'hp', 'lenovo', 'lg', 'microsoft', 'msi', 'razer', 'samsung'];

// ============================================================================
// 2. CONTEXTUAL CHECKERS (Negation & Preference)
// ============================================================================
const getWordRangeContext = (query: string, word: string) => {
    const idx = query.toLowerCase().indexOf(word.toLowerCase());
    if (idx === -1) return { prefix: '', suffix: '' };

    const prefix = query.substring(Math.max(0, idx - 30), idx);
    const suffix = query.substring(idx + word.length, Math.min(query.length, idx + word.length + 30));
    return { prefix, suffix };
};

const isNegatedContext = (prefix: string): boolean => {
    const negations = /\b(no|non|not|without|except|excluding|senza|tranne|escluso|sin|excepto|sans|pas|ohne|nicht|kein|keine|sem|exceto)\b/i;
    const positiveConjunctions = /\b(but|ma|mais|sino|pero|sondern|aber|instead|invece|prefer|like|come|como|comme|wie)\b/i;

    if (negations.test(prefix)) {
        const negMatch = prefix.match(negations);
        const postNegationPrefix = prefix.substring(negMatch!.index! + negMatch![0].length);
        return !positiveConjunctions.test(postNegationPrefix);
    }
    return false;
};

const isPreferredContext = (prefix: string): boolean => {
    const preferences = /\b(prefer|prefere|preferisco|preferirei|preferibile|prefiero|preferido|préfère|bevorzuge|lieber|favorit|favorite|favourite|preferir)\b/i;
    return preferences.test(prefix);
};

// ============================================================================
// 3. FUSE SEARCH ENGINE CONFIGURATION
// ============================================================================
const tagFuse = new Fuse(tagDictionary, {
    keys: ['keywords'],
    threshold: 0.2, // Low value forces strict matching properties
    includeMatches: true,
    minMatchCharLength: 4
});

const filterFuse = new Fuse(filterDictionary, {
    keys: ['keywords'],
    threshold: 0.2,
    includeMatches: true,
    minMatchCharLength: 3
});

const brandFuse = new Fuse(brands.map(b => ({ brand: b })), {
    keys: ['brand'],
    threshold: 0.15,
    includeMatches: true,
    minMatchCharLength: 3
});

// ============================================================================
// 4. EXPORTED PARSING API
// ============================================================================
export const getDetectedTags = (query: string): DetectedTag[] => {
    if (!query.trim()) return [];

    const cleanQuery = query.toLowerCase();
    const words = cleanQuery.split(/[\s,.\/()!?\-]+/);
    const uniqueTags = new Map<string, DetectedTag>();

    const explicitExclusions = new Set([
        'need', 'comput', 'computer', 'laptop', 'para', 'pour', 'fuer', 'computador', 'ordinateur', 'pc'
    ]);

    const containsExplicitGaming = /\b(game|gaming|videogiochi|giocare|gioco|fortnite|minecraft|cyberpunk|steam|playstation|console|fps|rpg|mmo|esport|league of legends|valorant|cod|call of duty|gtx|rtx|nvidia|gpu dedicated)\b/i.test(cleanQuery);
    const containsExplicitMedia = /\b(netflix|streaming|movie|movies|youtube|entertainment|intrattenimento|serie|videochiamate|video calls?|film|music|musica)\b/i.test(cleanQuery);
    const containsExplicitPerformance = /\b(high performance|performance|potente|prestazioni|veloce|premium|beast|monster|high-end|high end)\b/i.test(cleanQuery);

    words.forEach(word => {
        if (word.length < 4 || explicitExclusions.has(word)) return;

        const results = tagFuse.search(word);
        results.forEach(result => {
            const { prefix } = getWordRangeContext(cleanQuery, word);

            // Double check structural match validity (Stops loose collisions like gaming -> entertainment)
            const matchedIndices = result.matches?.[0]?.indices || [];
            const isTooFuzzy = matchedIndices.some(idx => {
                const matchLength = idx[1] - idx[0] + 1;
                return matchLength < word.length * 0.75;
            });

            if (isTooFuzzy) return;

            if (!isNegatedContext(prefix)) {
                uniqueTags.set(result.item.label, {
                    label: result.item.label,
                    color: result.item.color
                });
            }
        });
    });

    if (!containsExplicitGaming) {
        uniqueTags.delete('🎮 Gaming');
    }
    if (!containsExplicitMedia) {
        uniqueTags.delete('🎬 Media & Entertainment');
    }
    if (!containsExplicitPerformance) {
        uniqueTags.delete('🚀 High Performance');
    }

    return Array.from(uniqueTags.values()).sort((a, b) => {
        const aPriority = tagPriority.get(a.label) ?? 999;
        const bPriority = tagPriority.get(b.label) ?? 999;
        return aPriority - bPriority;
    });
};

export const getDetectedTagLabels = (query: string) => getDetectedTags(query).map(tag => stripTagEmoji(tag.label));

export const detectSemanticFilters = (query: string): Pick<WizardFilters, 'os' | 'ram' | 'storage' | 'processor' | 'brand' | 'gpuType'> => {
    const q = query.toLowerCase();

    const filters: Pick<WizardFilters, 'os' | 'ram' | 'storage' | 'processor' | 'brand' | 'gpuType'> = {
        os: '', ram: '', storage: '', processor: '', brand: '', gpuType: ''
    };

    const unifiedQuery = q.replace(/touch\s*screen/g, 'touchscreen')
        .replace(/2\s*in\s*1/g, '2-in-1')
        .replace(/low\s*cost/g, 'lowcost')
        .replace(/intel\s*graphics/g, 'intel graphics')
        .replace(/core\s*i/g, 'core i')
        .replace(/ryzen\s*/g, 'ryzen ');

    const words = unifiedQuery.split(/[\s,.\/()!?\-]+/);

    words.forEach(word => {
        if (word.length < 3) return;

        const matchesCompoundProcessor = q.includes(`core ${word}`) || q.includes(`ryzen ${word}`);

        const filterResults = filterFuse.search(word);
        filterResults.forEach(res => {
            const { prefix } = getWordRangeContext(q, word);
            if (!isNegatedContext(prefix)) {
                const { field, value } = res.item;

                if (field === 'processor' && !matchesCompoundProcessor && !/^[ir]\d$/i.test(word)) {
                    return;
                }
                filters[field] = value;
            }
        });

        const brandResults = brandFuse.search(word);
        brandResults.forEach(res => {
            const targetBrand = res.item.brand;
            const { prefix } = getWordRangeContext(q, word);
            if (!isNegatedContext(prefix) && !isPreferredContext(prefix)) {
                filters.brand = targetBrand;
            }
        });
    });

    if (/\b(macbook|mac)\b/.test(q)) {
        const { prefix } = getWordRangeContext(q, 'mac');
        if (!isNegatedContext(prefix) && !isPreferredContext(prefix)) {
            filters.brand = 'apple';
            filters.os = 'Mac-os';
        }
    }

    const explicitIntegratedGpu = /\b(integrated gpu|gpu integrated|grafica integrata|scheda integrata|integrated graphics|intel graphics|iris xe|uhd graphics|amd graphics integrated)\b/i.test(unifiedQuery);
    if (!explicitIntegratedGpu && !/\b(lightweight|travel|portable|battery|office|everyday|study|school|browser|email)\b/i.test(unifiedQuery)) {
        if (filters.gpuType === 'integrated') {
            filters.gpuType = '';
        }
    }

    if (/\bwin(dows)?\s*(10|11)?\b/.test(q)) {
        const { prefix } = getWordRangeContext(q, 'win');
        if (!isNegatedContext(prefix)) filters.os = 'windows';
    }

    const ramMatch = q.match(/\b(4|8|16|32|64)\s*(?:gb\s*ram|go\s*ram|ram|giga|go|gb)\b/) || q.match(/\b(?:ram|mémoire|memoria|arbeitsspeicher)\s*(4|8|16|32|64)\b/);
    if (ramMatch) {
        const { prefix } = getWordRangeContext(q, ramMatch[1]);
        if (!isNegatedContext(prefix)) filters.ram = ramMatch[1];
    }

    const tbMatch = q.match(/\b([12])\s*(?:tb|to|tera|terabyte)\b/);
    if (tbMatch) {
        const { prefix } = getWordRangeContext(q, tbMatch[1]);
        if (!isNegatedContext(prefix)) filters.storage = `${tbMatch[1]}tb`;
    } else {
        const storageGbMatch = q.match(/\b(128|256|512)\s*(?:gb|go|ssd|hd|giga|storage|disco|disk)\b/);
        if (storageGbMatch) {
            const { prefix } = getWordRangeContext(q, storageGbMatch[1]);
            if (!isNegatedContext(prefix)) filters.storage = `${storageGbMatch[1]}gb`;
        }
    }

    return filters;
};

export const detectBudgetFilter = (query: string): number | null => {
    const q = query.toLowerCase();
    const match = q.match(/(?:^|[\s·,;])(?:less than|less|lower than|lower|smaller than|smaller|under|max|massimo|sotto i|sotto|budget di|budget von|budget de|budget|menos de|menos|menor de|menor|inferior a|inferior|máximo|presupuesto de|presupuesto|moins de|moins|inférieur à|inférieur|maximum|sous|unter|weniger als|weniger|kleiner als|kleiner|maximal|price|prezzo|precio|prix|preis|around|about|approx|approximately|circa|all\'incirca|intorno a|intorno|environ|autour de|autour|alrededor de|alrededor|cerca de|cerca|aproximadamente|ungefähr|etwa|rund|ca|minore di|minore|inferiore a|inferiore|≤|<=|<)\s*(?:<=|<=|≤|<|=)?\s*(?:€|\$)?\s*(\d+)\b\s*(?:€|\$|euro|euros|dollars)?/i);
    if (match) {
        return parseInt(match[1], 10);
    }
    return null;
};

export const stripBudgetFromQuery = (query: string): string => {
    const regex = /(?:less than|less|lower than|lower|smaller than|smaller|under|max|massimo|sotto i|sotto|budget di|budget von|budget de|budget|menos de|menos|menor de|menor|inferior a|inferior|máximo|presupuesto de|presupuesto|moins de|moins|inférieur à|inférieur|maximum|sous|unter|weniger als|weniger|kleiner als|kleiner|maximal|price|prezzo|precio|prix|preis|around|about|approx|approximately|circa|all\'incirca|intorno a|intorno|environ|autour de|autour|alrededor de|alrededor|cerca de|cerca|aproximadamente|ungefähr|etwa|rund|ca|minore di|minore|inferiore a|inferiore|≤|<=|<)\s*(?:<=|<=|≤|<|=)?\s*(?:€|\$)?\s*\d+\b\s*(?:€|\$|euro|euros|dollars)?/gi;
    let newQuery = query.replace(regex, '');
    newQuery = newQuery.replace(/\s*[·|,\s]\s*$/, '').replace(/^\s*[·|,\s]\s*/, '').replace(/\s*[·|,\s]\s*[·|,\s]\s*/g, ' · ').trim();
    return newQuery;
};

export const stripFilterFromQuery = (query: string, filterType: string, value: string): string => {
    let newQuery = query;
    if (filterType === 'ram') {
        const regex = new RegExp(`\\b${value}\\s*(?:gb\\s*ram|go\\s*ram|ram|giga|go|gb)\\b|\\b(?:ram|mémoire|memoria|arbeitsspeicher)\\s*${value}\\b`, 'gi');
        newQuery = newQuery.replace(regex, '');
    } else if (filterType === 'storage') {
        const cleanValue = value.replace(/(gb|tb)/gi, '');
        const regex = new RegExp(`\\b${cleanValue}\\s*(?:gb|go|tb|to|ssd|hd|giga|storage|disco|disk|tera|terabyte)\\b`, 'gi');
        newQuery = newQuery.replace(regex, '');
    } else {
        const regex = new RegExp(`\\b${value}\\b`, 'gi');
        newQuery = newQuery.replace(regex, '');
    }
    newQuery = newQuery.replace(/\s*[·|,\s]\s*$/, '').replace(/^\s*[·|,\s]\s*/, '').replace(/\s*[·|,\s]\s*[·|,\s]\s*/g, ' · ').trim();
    return newQuery;
};
