import React, { useState, useEffect, useRef } from 'react';
import { Search, ArrowUp, Mic, MicOff } from 'lucide-react';
import CategorySelector from '../CategorySelector';
import { PLACEHOLDERS, toSupportedLanguage } from './constants';
import type { SearchMode, SelectedCategories } from './types';
import IntentChips from './IntentChips';

interface SearchModeSectionProps {
    language: string;
    t: (key: string) => string;
    searchMode: SearchMode;
    setSearchMode: (mode: SearchMode) => void;
    semanticQuery: string;
    setSemanticQuery: (query: string) => void;
    placeholderIndex: number;
    textareaRef: React.RefObject<HTMLTextAreaElement | null>;
    selectedCategories: SelectedCategories;
    handleCategorySelect: (categoryId: string) => void;
    detectedTags: Array<{ id: string; label: string; emoji: string }>;
    onRemoveTag: (id: string) => void;
    onAddTag: (tag: { id: string; label: string; emoji: string }) => void;
    onSubmit: () => void;
    activeFilters?: Array<{ type: string; value: string; label: string }>;
    onRemoveFilter?: (type: string, value: string) => void;
    onSelectSuggestion?: (query: string) => void;
}

const titleByLanguage = {
    it: 'Trova il laptop perfetto',
    es: 'Encuentra el portátil perfecto',
    fr: 'Trouvez le portable parfait',
    de: 'Finde den perfekten Laptop',
    en: 'Find the perfect laptop'
};

const subtitleByLanguage: Record<string, string> = {
    it: 'Prototipo accademico di raccomandazione & ricerca semantica (Tesi 2025 · Dataset Amazon aggiornato al 2023)',
    en: 'Academic recommendation & semantic search prototype (2025 Thesis · Amazon Catalog updated to 2023)',
    es: 'Prototipo académico de recomendación y búsqueda semántica (Tesis 2025 · Catálogo de Amazon actualizado a 2023)',
    fr: 'Prototype académique de recommandation et recherche sémantique (Thèse 2025 · Catalogue Amazon mis à jour en 2023)',
    de: 'Akademischer Prototyp für Empfehlungen & semantische Suche (Thesis 2025 · Amazon-Katalog aktualisiert bis 2023)'
};

const ALL_TAGS = [
    { id: 'gaming', label: 'Gaming', emoji: '🎮' },
    { id: 'dev-cad', label: 'Dev & CAD', emoji: '💻' },
    { id: 'design-editing', label: 'Design & Editing', emoji: '🎨' },
    { id: 'office-business', label: 'Office & Business', emoji: '📁' },
    { id: 'study', label: 'Study', emoji: '🎓' },
    { id: 'travel-battery', label: 'Travel & Battery', emoji: '🔋' },
    { id: 'media-entertainment', label: 'Media & Entertainment', emoji: '🎬' },
    { id: 'budget-friendly', label: 'Budget Friendly', emoji: '🏷️' },
    { id: 'high-performance', label: 'High Performance', emoji: '🚀' },
    { id: 'touch-2-in-1', label: 'Touch & 2-in-1', emoji: '✍️' },
    { id: 'professional', label: 'Professional', emoji: '💼' },
    { id: 'everyday', label: 'Everyday', emoji: '☕' }
];

const KEYWORD_MAP: Record<string, string[]> = {
    gaming: ['gaming', 'gioco', 'giocare', 'games', 'game', 'play', 'graphics', 'grafica', 'scheda video', 'gpu'],
    'dev-cad': ['dev', 'cad', 'developer', 'programmare', 'programmazione', 'coding', 'code', 'compilare', 'compilazione', 'sviluppo', 'matlab', 'autocad'],
    'design-editing': ['design', 'editing', 'grafica', 'foto', 'video', 'rendering', 'photoshop', 'illustrator', 'premiere', 'montaggio'],
    'office-business': ['office', 'business', 'ufficio', 'lavoro', 'documenti', 'work', 'excel', 'word', 'powerpoint', 'pdf'],
    study: ['study', 'studio', 'studiare', 'scuola', 'università', 'school', 'university', 'college', 'homework', 'lezioni', 'slide'],
    'travel-battery': ['travel', 'battery', 'viaggio', 'viaggiare', 'batteria', 'autonomia', 'leggero', 'portabile', 'lightweight', 'peso', 'sottile'],
    'media-entertainment': ['media', 'entertainment', 'netflix', 'film', 'serie', 'streaming', 'youtube', 'musica', 'music', 'video', 'schermo'],
    'budget-friendly': ['budget', 'friendly', 'economico', 'risparmio', 'cheap', 'prezzo basso', 'low price', 'sotto', 'risparmiare'],
    'high-performance': ['high', 'performance', 'prestazioni', 'potente', 'veloce', 'powerful', 'fast', 'heavy', 'i7', 'i9', 'ryzen', 'compilation'],
    'touch-2-in-1': ['touch', '2-in-1', '2in1', 'convertibile', 'convertible', 'schermo touch', 'penna', 'pen', 'tavoletta'],
    professional: ['professional', 'professionale', 'business professional', 'professionisti', 'lavoro'],
    everyday: ['everyday', 'quotidiano', 'giorno', 'casa', 'home', 'navigare', 'browser', 'web', 'social', 'facebook', 'instagram', 'mail']
};

const suggestionsByLanguage: Record<string, Array<{ emoji: string; query: string; label: string }>> = {
    it: [
        { emoji: "🎮", query: "laptop da gaming utilizzabile in ufficio", label: "Gaming per ufficio" },
        { emoji: "✈️", query: "portatile leggero ed economico per viaggiare con buona batteria", label: "Leggero da viaggio" },
        { emoji: "🎨", query: "computer ad alte prestazioni per montaggio video e grafica", label: "Grafica e video" },
        { emoji: "💻", query: "computer semplice per netflix e studio economico", label: "Netflix e studio" },
        { emoji: "🚀", query: "portatile potente per programmazione e compilazione", label: "Programmazione & Dev" },
        { emoji: "🏷️", query: "miglior pc sotto i 500 euro per lavoro", label: "Budget sotto 500€" }
    ],
    en: [
        { emoji: "🎮", query: "gaming laptop that I can use in office", label: "Gaming for office" },
        { emoji: "✈️", query: "cheap lightweight travel laptop with good battery life", label: "Light travel laptop" },
        { emoji: "🎨", query: "high performance computer for video editing and graphics", label: "Graphics & video" },
        { emoji: "💻", query: "simple cheap laptop for netflix and studying", label: "Netflix & studying" },
        { emoji: "🚀", query: "powerful laptop for programming and compilations", label: "Programming & dev" },
        { emoji: "🏷️", query: "best laptop under 500 euros for office work", label: "Budget under 500$" }
    ],
    es: [
        { emoji: "🎮", query: "portátil de gaming para uso en oficina", label: "Gaming de oficina" },
        { emoji: "✈️", query: "portátil ligera y económica para viajar con buena batería", label: "Viaje ligero" },
        { emoji: "🎨", query: "ordenador de alto rendimiento para edición de vídeo y gráficos", label: "Vídeo y gráficos" },
        { emoji: "💻", query: "dispositivo sencillo para netflix y estudiar económico", label: "Netflix y estudio" },
        { emoji: "🚀", query: "portátil potente para programación y desarrollo", label: "Programación y dev" },
        { emoji: "🏷️", query: "mejor portátil por menos de 500 euros para oficina", label: "Presupuesto bajo 500€" }
    ],
    fr: [
        { emoji: "🎮", query: "ordinateur portable de gaming utilisable au bureau", label: "Gaming pour bureau" },
        { emoji: "✈️", query: "ordinateur portable léger et économique pour voyage avec bonne batterie", label: "Voyage léger" },
        { emoji: "🎨", query: "ordinateur haute performance pour montage vidéo et graphisme", label: "Graphisme & vidéo" },
        { emoji: "💻", query: "appareil simple pour netflix et études pas cher", label: "Netflix & études" },
        { emoji: "🚀", query: "ordinateur portable puissant pour programmation et développement", label: "Programmation & dev" },
        { emoji: "🏷️", query: "meilleur ordinateur portable à moins de 500 euros pour bureau", label: "Budget moins de 500€" }
    ],
    de: [
        { emoji: "🎮", query: "gaming laptop fürs büro nutzbar", label: "Gaming im Büro" },
        { emoji: "✈️", query: "leichter und günstiger reise laptop mit gutem akku", label: "Leichter Reise-Laptop" },
        { emoji: "🎨", query: "hochleistungscomputer für videoschnitt und grafikdesign", label: "Grafik & Videoschnitt" },
        { emoji: "💻", query: "einfaches gerät für netflix und studium günstig", label: "Netflix & Studium" },
        { emoji: "🚀", query: "leistungsstarker laptop für programmierung und entwicklung", label: "Programmierung & Dev" },
        { emoji: "🏷️", query: "bester laptop unter 500 euro für büroarbeit", label: "Budget unter 500€" }
    ]
};

const getSpeechLocale = (lang: string) => {
    switch (lang) {
        case 'it': return 'it-IT';
        case 'es': return 'es-ES';
        case 'fr': return 'fr-FR';
        case 'de': return 'de-DE';
        default: return 'en-US';
    }
};

const SearchModeSection = ({
    language,
    t,
    searchMode,
    setSearchMode,
    semanticQuery,
    setSemanticQuery,
    placeholderIndex,
    textareaRef,
    selectedCategories,
    handleCategorySelect,
    detectedTags,
    onRemoveTag,
    onAddTag,
    onSubmit,
    activeFilters = [],
    onRemoveFilter,
    onSelectSuggestion
}: SearchModeSectionProps) => {
    const supportedLanguage = toSupportedLanguage(language);
    const availableTags = ALL_TAGS.filter(
        (tag) => !detectedTags.some((active) => active.id === tag.id)
    );
    const suggestions = suggestionsByLanguage[supportedLanguage] || suggestionsByLanguage['en'];

    const [isListening, setIsListening] = useState(false);
    const [speechSupported] = useState(() => {
        if (typeof window !== 'undefined') {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            return !!SpeechRecognition;
        }
        return false;
    });
    const recognitionRef = useRef<any>(null);

    const toggleListening = () => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        if (isListening) {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
            setIsListening(false);
        } else {
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = getSpeechLocale(language);

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                if (transcript) {
                    setSemanticQuery(semanticQuery ? `${semanticQuery.trim()} ${transcript}` : transcript);
                }
            };

            recognition.onerror = (event: any) => {
                console.error('Speech recognition error:', event.error);
                setIsListening(false);
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            recognitionRef.current = recognition;
            recognition.start();
        }
    };

    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        };
    }, [recognitionRef]);

    const suggestedTags = (() => {
        if (!semanticQuery.trim() || semanticQuery.length < 2) return [];
        const queryLower = semanticQuery.toLowerCase();
        const words = queryLower.split(/\s+/).filter(w => w.length >= 2);
        
        return ALL_TAGS.filter(tag => {
            const isActive = detectedTags.some(active => active.id === tag.id);
            if (isActive) return false;
            
            if (tag.label.toLowerCase().includes(queryLower) || tag.id.toLowerCase().includes(queryLower)) {
                return true;
            }
            
            const keywords = KEYWORD_MAP[tag.id] || [];
            return keywords.some(keyword => 
                words.some(word => keyword.includes(word) || word.includes(keyword))
            );
        });
    })();

    return (
        <div className="relative space-y-4">
            <div className="text-center py-2 space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-semibold font-display text-foreground tracking-tight">
                    {titleByLanguage[supportedLanguage]}
                </h2>
                <p className="text-xs sm:text-sm font-sans text-muted-foreground max-w-xl mx-auto leading-relaxed">
                    {subtitleByLanguage[supportedLanguage]}
                </p>
            </div>



            {searchMode === 'semantic' ? (
                <div className="space-y-4">
                    <div className="relative w-full">
                        <div className="grid grid-cols-[auto_1fr_auto] items-end bg-background/50 border border-border focus-within:border-primary rounded-md px-3.5 py-2.5 transition-colors duration-200">
                            <div className="shrink-0 h-8 w-8 flex items-center justify-center text-muted-foreground mb-1">
                                <Search className="w-4 h-4" />
                            </div>
                            <textarea
                                ref={textareaRef}
                                id="semantic-search-textarea"
                                name="semantic-query"
                                aria-label={language === 'it' ? 'Ricerca laptop con IA' : 'AI laptop search'}
                                rows={1}
                                maxLength={500}
                                className="w-full min-w-0 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-foreground placeholder-muted-foreground/50 text-sm resize-none overflow-hidden py-1.5 px-3 leading-normal min-h-[40px] max-h-[180px] break-words placeholder:whitespace-nowrap placeholder:truncate"
                                placeholder={PLACEHOLDERS[supportedLanguage][placeholderIndex] || 'Search...'}
                                value={semanticQuery}
                                onChange={(event) => setSemanticQuery(event.target.value)}
                            />
                            <div className="flex items-center gap-1.5 mb-0.5 shrink-0">
                                {speechSupported && (
                                    <button
                                        onClick={toggleListening}
                                        className={`p-1.5 rounded-full transition-all duration-300 cursor-pointer border-0 flex items-center justify-center shrink-0 w-[28px] h-[28px] ${
                                            isListening
                                                ? 'bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/45 shadow-[0_0_12px_rgba(243,139,168,0.35)] animate-pulse'
                                                : 'text-muted-foreground hover:text-primary hover:bg-border/80'
                                        }`}
                                        type="button"
                                        aria-label={isListening ? "Stop listening" : "Start voice search"}
                                        title={isListening ? "Stop listening" : "Start voice search"}
                                    >
                                        {isListening ? <MicOff className="w-4 h-4 text-[#ef4444]" /> : <Mic className="w-4 h-4" />}
                                    </button>
                                )}
                                {semanticQuery && (
                                    <button
                                        onClick={() => setSemanticQuery('')}
                                        className="p-1.5 text-muted-foreground hover:text-[#ef4444] rounded-full hover:bg-border/80 transition-all hover:rotate-90 cursor-pointer border-0"
                                        type="button"
                                        aria-label="Clear search"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                )}
                                <button
                                    onClick={onSubmit}
                                    className="rounded-full p-1.5 bg-primary text-background hover:brightness-110 flex items-center justify-center transition-all cursor-pointer border-0 w-[28px] h-[28px] shrink-0"
                                    type="button"
                                    aria-label="Submit search"
                                >
                                    <ArrowUp className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        {/* Live Tag Suggestions Panel */}
                        {suggestedTags.length > 0 && (
                            <div className="w-full mt-3 bg-card/45 border border-border/60 rounded-2xl p-2.5 backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-200">
                                <div className="px-2.5 py-1 text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider select-none">
                                    {language === 'it' ? 'Aggiungi Tag Correlati' : language === 'es' ? 'Añadir Etiquetas Relacionadas' : language === 'fr' ? 'Ajouter des Tags Associés' : language === 'de' ? 'Relevante Tags hinzufügen' : 'Add Related Tags'}
                                </div>
                                <div className="flex flex-wrap gap-2 p-1.5 max-h-36 overflow-y-auto scrollbar-thin">
                                    {suggestedTags.map(tag => (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => {
                                                onAddTag(tag);
                                                textareaRef.current?.focus();
                                            }}
                                            className="px-3 py-1.5 rounded-xl bg-border/60 border border-input hover:border-primary text-foreground hover:text-primary transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <span>{tag.emoji}</span>
                                            <span>{tag.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-start items-center px-2 select-none mt-2">
                        <span className="text-muted-foreground text-xs font-semibold">{semanticQuery.length}/500</span>
                    </div>

                    <div>
                        <IntentChips
                            detectedTags={detectedTags}
                            availableTags={availableTags}
                            onRemoveTag={onRemoveTag}
                            onAddTag={onAddTag}
                            activeFilters={activeFilters}
                            onRemoveFilter={onRemoveFilter}
                        />
                    </div>

                    <div className="flex flex-col items-start w-full space-y-3">
                        <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-widest select-none">
                            {t('trySearching')}
                        </span>
                        
                        {/* Mobile Only: Moving Marquee (Right to Left) */}
                        <div className="block sm:hidden w-full overflow-hidden relative -mx-4 px-4">
                            {/* Gradient fading edges */}
                            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
                            
                            <div className="animate-marquee flex gap-2.5 pb-2">
                                {/* First set */}
                                {suggestions.map((prompt, index) => (
                                    <button
                                        key={`wizard-prompt-mob-1-${index}`}
                                        type="button"
                                        onClick={() => {
                                            if (onSelectSuggestion) {
                                                onSelectSuggestion(prompt.query);
                                            } else {
                                                setSemanticQuery(prompt.query);
                                                setTimeout(() => {
                                                    onSubmit();
                                                }, 50);
                                            }
                                        }}
                                        className="p-3 rounded-xl border border-border/60 bg-background/45 active:bg-border/40 active:border-primary/50 transition-all duration-300 text-left flex flex-col justify-center shrink-0 w-[220px] focus:outline-none focus:border-primary/50 focus:ring-0 cursor-pointer"
                                    >
                                        <div className="flex items-center justify-between gap-1.5 text-xs font-semibold text-foreground w-full">
                                            <span className="truncate">{prompt.label}</span>
                                            <Search className="w-3.5 h-3.5 text-primary opacity-80 shrink-0" />
                                        </div>
                                        <span className="block text-[10px] text-muted-foreground/80 leading-normal line-clamp-2 mt-1">
                                            {prompt.query}
                                        </span>
                                    </button>
                                ))}
                                {/* Duplicate set for seamless looping */}
                                {suggestions.map((prompt, index) => (
                                    <button
                                        key={`wizard-prompt-mob-2-${index}`}
                                        type="button"
                                        onClick={() => {
                                            if (onSelectSuggestion) {
                                                onSelectSuggestion(prompt.query);
                                            } else {
                                                setSemanticQuery(prompt.query);
                                                setTimeout(() => {
                                                    onSubmit();
                                                }, 50);
                                            }
                                        }}
                                        className="p-3 rounded-xl border border-border/60 bg-background/45 active:bg-border/40 active:border-primary/50 transition-all duration-300 text-left flex flex-col justify-center shrink-0 w-[220px] focus:outline-none focus:border-primary/50 focus:ring-0 cursor-pointer"
                                    >
                                        <div className="flex items-center justify-between gap-1.5 text-xs font-semibold text-foreground w-full">
                                            <span className="truncate">{prompt.label}</span>
                                            <Search className="w-3.5 h-3.5 text-primary opacity-80 shrink-0" />
                                        </div>
                                        <span className="block text-[10px] text-muted-foreground/80 leading-normal line-clamp-2 mt-1">
                                            {prompt.query}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Desktop Only: Static Grid */}
                        <div className="hidden sm:grid sm:grid-cols-3 sm:gap-2.5 sm:w-full">
                            {suggestions.map((prompt, index) => (
                                <button
                                    key={`wizard-prompt-desk-${index}`}
                                    type="button"
                                    onClick={() => {
                                        if (onSelectSuggestion) {
                                            onSelectSuggestion(prompt.query);
                                        } else {
                                            setSemanticQuery(prompt.query);
                                            setTimeout(() => {
                                                onSubmit();
                                            }, 50);
                                        }
                                    }}
                                    className="p-3 rounded-xl border border-border/60 bg-background/45 hover:bg-border/40 hover:border-primary/50 transition-all duration-300 cursor-pointer text-left flex flex-col justify-center w-full focus:outline-none focus:border-primary/50 focus:ring-0"
                                >
                                    <div className="flex items-center justify-between gap-1.5 text-xs font-semibold text-foreground w-full">
                                        <span className="truncate">{prompt.label}</span>
                                        <Search className="w-3.5 h-3.5 text-primary opacity-80 shrink-0" />
                                    </div>
                                    <span className="block text-[11px] text-muted-foreground/80 leading-normal line-clamp-2 mt-1">
                                        {prompt.query}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    {/* Hallmark Typographic Link CTA for switching to classic mode */}
                    <div className="flex justify-center pt-2">
                        <button
                            type="button"
                            onClick={() => setSearchMode('classic')}
                            className="text-muted-foreground hover:text-foreground text-sm font-medium inline-flex items-center gap-1 cursor-pointer transition-colors bg-transparent border-0 outline-none"
                        >
                            {language === 'it' ? 'Oppure sfoglia per categoria' : language === 'es' ? 'O buscar por categoría' : language === 'fr' ? 'Ou parcourir par catégorie' : language === 'de' ? 'Oder nach Kategorie durchsuchen' : 'Or browse by category'} <span className="text-primary ml-1 transition-transform group-hover:translate-x-1">→</span>
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <CategorySelector
                        selectedCategories={selectedCategories}
                        handleCategorySelect={handleCategorySelect}
                    />
                    {/* Hallmark Typographic Link CTA for switching back to AI mode */}
                    <div className="flex justify-center pt-2">
                        <button
                            type="button"
                            onClick={() => setSearchMode('semantic')}
                            className="text-muted-foreground hover:text-foreground text-sm font-medium inline-flex items-center gap-1 cursor-pointer transition-colors bg-transparent border-0 outline-none"
                        >
                            <span className="text-primary mr-1 transition-transform group-hover:-translate-x-1">←</span> {language === 'it' ? 'Torna alla Ricerca AI' : language === 'es' ? 'Volver a la Búsqueda AI' : language === 'fr' ? 'Retour à la Recherche IA' : language === 'de' ? 'Zurück zur KI-Suche' : 'Back to AI Search'}
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
};

export default SearchModeSection;
