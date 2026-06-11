// multilanguage.js
const translations = {
    it: {
        title: "FindYourLaptop",
        langItalian: "🇮🇹 Italiano",
        langEnglish: "🇬🇧 English",
        howToFind: "Come Trovare il Tuo Portatile Ideale",
        stepsIntro: "Bastano pochi semplici passi:",
        categories: "Categorie",
        categoriesDesc: "Scegli una categoria principale e una secondaria per combinare le caratteristiche",
        budget: "Budget",
        budgetDesc: "Indica la tua fascia di prezzo preferita",
        advancedFilters: "Filtri Avanzati",
        advancedFiltersDesc: "Personalizza la ricerca con filtri aggiuntivi",
        resultsInfo: "I risultati sono ordinati per compatibilità con le tue preferenze e per data di rilascio, privilegiando i modelli più recenti.",
        prototypeNote: "Questo è un prototipo con dati aggiornati al 2023.",
        usageStep: "Utilizzi dei Portatili",
        selectUsageStep: "Seleziona due utilizzi del portatile",
        primaryUsage: "Utilizzo Principale",
        secondaryUsage: "Utilizzo Secondario",
        selectPrimaryUse: "Seleziona utilizzo principale",
        selectSecondaryUse: "Seleziona utilizzo secondario",
        useWorkstation: "💼 Workstation - Alte prestazioni",
        useCreative: "🎨 Creativo - Grafica, video, design",
        useTravel: "✈️ Viaggio - Portabilità e autonomia",
        useEducation: "📚 Studio - Per studenti",
        useGaming: "🎮 Gaming - Videogiochi",
        useEveryday: "💻 Quotidiano - Uso di tutti i giorni",
        useProfessional: "🧑‍💼 Professionale - Lavoro d'ufficio",
        useBusiness: "🏢 Business - Produttività aziendale",
        primaryUsageTooltip: "Scegli l'uso principale del laptop",
        secondaryUsageTooltip: "Scegli un uso secondario complementare",
        filterLaptop: "Filtra il tuo laptop (Opzionale)",
        osLabel: "Sistema Operativo",
        osAll: "Tutti i sistemi operativi",
        screenLabel: "Dimensione Schermo",
        screenAll: "Tutte le dimensioni",
        screenUpTo13: 'Fino a 13"',
        screen16Plus: '16" o più',
        ramLabel: "RAM",
        ramAll: "Tutta la RAM",
        ram32plus: "32 GB o più",
        gpuLabel: "Tipo GPU",
        gpuAll: "Tutte",
        gpuIntegrated: "Integrata",
        gpuDedicated: "Dedicata",
        storeLabel: "Negozio",
        storeAll: "Tutti i negozi",
        budgetQuestion: "Quale é il tuo budget?",
        selectBudget: "Seleziona la fascia di prezzo",
        noBudget: "Nessun budget",
        budgetVeryLow: "💸 Entry Level - Fino a 300€",
        budgetLow: "💰 Base - 300€ - 600€",
        budgetMedium: "💸 Medio - 600€ - 1000€",
        budgetHigh: "💵 Premium - 1000€ - 1500€",
        budgetVeryHigh: "💳 Pro - 1500€ - 2000€",
        budgetUltraHigh: "💎 Ultra - Oltre 2000€",
        findLaptop: "Trova il Mio Computer Ideale",
        loading: "Ricerca in corso...",
        footerNote: "Prototipo  - Dati aggiornati al 2023",
        processor: "Processore",
        ramSpec: "RAM",
        gpu: "Scheda Grafica",
        storage: "Archiviazione",
        screen: "Schermo",
        os: "Sistema Operativo",
        year: "Anno",
        brand: "Marca",
        weight: "Peso",
        dimensions: "Dimensioni",
        touchscreen: "Touchscreen",
        convertible: "Convertibile",
        yes: "Sì",
        no: "No",
        buy: "Acquista",
        searchGoogle: "Cerca su Google",
        notAvailable: "Non disponibile",
        affinity: "Affinità",
        amazon: "Amazon",
        euronics: "Euronics",
    },
    en: {
        title: "FindYourLaptop",
        langItalian: "🇮🇹 Italian",
        langEnglish: "🇬🇧 English",
        howToFind: "How to Find Your Ideal Laptop",
        stepsIntro: "Just a few simple steps:",
        categories: "Categories",
        categoriesDesc: "Choose a primary and secondary category to combine features",
        budget: "Budget",
        budgetDesc: "Choose your preferred price range",
        advancedFilters: "Advanced Filters",
        advancedFiltersDesc: "Customize the search with additional filters",
        resultsInfo: "Results are sorted by compatibility with your preferences and release date, prioritizing the latest models.",
        prototypeNote: "This is a prototype with data updated to 2023.",
        usageStep: "Laptop Usage",
        selectUsageStep: "Select two laptop usages",
        primaryUsage: "Primary Usage",
        secondaryUsage: "Secondary Usage",
        selectPrimaryUse: "Select primary use",
        selectSecondaryUse: "Select secondary use",
        useWorkstation: "💼 Workstation - High Performance",
        useCreative: "🎨 Creative - Graphics, video, design",
        useTravel: "✈️ Travel - Portability & battery",
        useEducation: "📚 Education - For students",
        useGaming: "🎮 Gaming - Video games",
        useEveryday: "💻 Everyday - Daily use",
        useProfessional: "🧑‍💼 Professional - Office work",
        useBusiness: "🏢 Business - Business productivity",
        primaryUsageTooltip: "Choose the primary laptop use",
        secondaryUsageTooltip: "Choose a complementary secondary use",
        filterLaptop: "Filter your laptop (Optional)",
        osLabel: "Operating System",
        osAll: "All operating systems",
        screenLabel: "Screen Size",
        screenAll: "All sizes",
        screenUpTo13: 'Up to 13"',
        screen16Plus: '16" or more',
        ramLabel: "RAM",
        ramAll: "All RAM",
        ram32plus: "32 GB or more",
        gpuLabel: "GPU Type",
        gpuAll: "All",
        gpuIntegrated: "Integrated",
        gpuDedicated: "Dedicated",
        storeLabel: "Store",
        storeAll: "All stores",
        budgetQuestion: "What is your budget?",
        selectBudget: "Select your price range",
        noBudget: "No budget",
        budgetVeryLow: "💸 Entry Level - Up to 300€",
        budgetLow: "💰 Base - 300€ - 600€",
        budgetMedium: "💸 Medium - 600€ - 1000€",
        budgetHigh: "💵 Premium - 1000€ - 1500€",
        budgetVeryHigh: "💳 Pro - 1500€ - 2000€",
        budgetUltraHigh: "💎 Ultra - Above 2000€",
        findLaptop: "Find My Ideal Laptop",
        loading: "Searching...",
        footerNote: "Prototype - Data updated to 2023",
        processor: "Processor",
        ramSpec: "RAM",
        gpu: "GPU",
        storage: "Storage",
        screen: "Screen",
        os: "Operating System",
        year: "Year",
        brand: "Brand",
        weight: "Weight",
        dimensions: "Dimensions",
        touchscreen: "Touchscreen",
        convertible: "Convertible",
        yes: "Yes",
        no: "No",
        buy: "Buy",
        searchGoogle: "Search on Google",
        notAvailable: "Not available",
        affinity: "Affinity",
        amazon: "Amazon",
        euronics: "Euronics",
    }
};

let currentLang = localStorage.getItem("language") || "it";

function t(key) {
    return translations[currentLang][key] || key;
}

function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem("language", lang);

    // Update all elements with data-i18n
    document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.getAttribute("data-i18n");
        el.innerHTML = t(key);
    });
    // Update tooltip titles
    document.querySelectorAll("[data-i18n-title]").forEach(el => {
        const key = el.getAttribute("data-i18n-title");
        el.setAttribute("title", t(key));
    });
}

document.addEventListener("DOMContentLoaded", () => {
    setLanguage(currentLang);

    const languageDropdown = document.getElementById("languageDropdown");
    if (languageDropdown) {
        languageDropdown.value = currentLang;
        languageDropdown.addEventListener("change", () => {
            setLanguage(languageDropdown.value);
        });
    }
});
