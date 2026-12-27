import { toSupportedLanguage } from './constants';

interface SearchSuggestionsProps {
    language: string;
    t: (key: string) => string;
    onSelect: (query: string) => void;
}

const suggestionsByLanguage: Record<string, Array<{ query: string; label: string }>> = {
    it: [
        { query: "laptop da gaming utilizzabile in ufficio", label: "Gaming per ufficio" },
        { query: "portatile leggero ed economico per viaggiare con buona batteria", label: "Leggero da viaggio" },
        { query: "computer ad alte prestazioni per montaggio video e grafica", label: "Grafica e video" },
        { query: "computer semplice per netflix e studio economico", label: "Netflix e studio" },
        { query: "portatile potente per programmazione e compilazione", label: "Programmazione" },
        { query: "miglior pc sotto i 500 euro per lavoro", label: "Sotto i 500 €" }
    ],
    en: [
        { query: "gaming laptop that I can use in office", label: "Gaming for office" },
        { query: "cheap lightweight travel laptop with good battery life", label: "Light travel laptop" },
        { query: "high performance computer for video editing and graphics", label: "Graphics & video" },
        { query: "simple cheap laptop for netflix and studying", label: "Netflix & studying" },
        { query: "powerful laptop for programming and compilations", label: "Programming" },
        { query: "best laptop under 500 euros for office work", label: "Under €500" }
    ],
    es: [
        { query: "portátil de gaming para uso en oficina", label: "Gaming de oficina" },
        { query: "portátil ligera y económica para viajar con buena batería", label: "Viaje ligero" },
        { query: "ordenador de alto rendimiento para edición de vídeo y gráficos", label: "Vídeo y gráficos" },
        { query: "dispositivo sencillo para netflix y estudiar económico", label: "Netflix y estudio" },
        { query: "portátil potente para programación y desarrollo", label: "Programación" },
        { query: "mejor portátil por menos de 500 euros para oficina", label: "Menos de 500 €" }
    ],
    fr: [
        { query: "ordinateur portable de gaming utilisable au bureau", label: "Gaming pour bureau" },
        { query: "ordinateur portable léger et économique pour voyage avec bonne batterie", label: "Voyage léger" },
        { query: "ordinateur haute performance pour montage vidéo et graphisme", label: "Graphisme & vidéo" },
        { query: "appareil simple pour netflix et études pas cher", label: "Netflix & études" },
        { query: "ordinateur portable puissant pour programmation et développement", label: "Programmation" },
        { query: "meilleur ordinateur portable à moins de 500 euros pour bureau", label: "Moins de 500 €" }
    ],
    de: [
        { query: "gaming laptop fürs büro nutzbar", label: "Gaming im Büro" },
        { query: "leichter und günstiger reise laptop mit gutem akku", label: "Leichter Reise-Laptop" },
        { query: "hochleistungscomputer für videoschnitt und grafikdesign", label: "Grafik & Videoschnitt" },
        { query: "einfaches gerät für netflix und studium günstig", label: "Netflix & Studium" },
        { query: "leistungsstarker laptop für programmierung und entwicklung", label: "Programmierung" },
        { query: "bester laptop unter 500 euro für büroarbeit", label: "Unter 500 €" }
    ]
};

const SearchSuggestions = ({ language, t, onSelect }: SearchSuggestionsProps) => (
    <section aria-labelledby="suggestions-title">
        <h2 id="suggestions-title" className="text-sm">
            {t('trySearching').replace(/\s*:$/, '')}
        </h2>
        <ul className="mt-2 flex flex-wrap gap-2">
            {suggestionsByLanguage[toSupportedLanguage(language)].map(({ label, query }) => (
                <li key={query}>
                    <button
                        type="button"
                        title={query}
                        onClick={() => onSelect(query)}
                        className="min-h-10 rounded-md bg-brand-deep px-3.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-brand-deep"
                    >
                        {label}
                    </button>
                </li>
            ))}
        </ul>
    </section>
);

export default SearchSuggestions;
