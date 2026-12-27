import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Plus, X } from 'lucide-react';
import CategorySelector from '../CategorySelector';
import { PLACEHOLDERS, toSupportedLanguage } from './constants';
import type { SearchMode, SelectedCategories } from './types';
import IntentChips from './IntentChips';
import SearchSuggestions from './SearchSuggestions';
import HeroIllustration from '../HeroIllustration';
import { Button } from '../ui/button';

interface SearchModeSectionProps {
    language: string;
    t: (key: string) => string;
    searchMode: SearchMode;
    setSearchMode: (mode: SearchMode) => void;
    semanticQuery: string;
    setSemanticQuery: (query: string) => void;
    textareaRef: React.RefObject<HTMLTextAreaElement | null>;
    selectedCategories: SelectedCategories;
    handleCategorySelect: (categoryId: string) => void;
    detectedTags: Array<{ id: string; label: string; emoji: string }>;
    onRemoveTag: (id: string) => void;
    onAddTag: (tag: { id: string; label: string; emoji: string }) => void;
    onSubmit: () => void;
    onSelectSuggestion: (query: string) => void;
    activeFilters?: Array<{ type: string; value: string; label: string }>;
    onRemoveFilter?: (type: string, value: string) => void;
}

const titleByLanguage = {
    it: 'Che portatile ti serve?',
    en: 'What laptop do you need?',
    es: '¿Qué portátil necesitas?',
    fr: 'Quel ordinateur vous faut-il ?',
    de: 'Welchen Laptop brauchst du?'
};

const subtitleByLanguage = {
    it: 'Raccontacelo con parole tue. Cerchiamo tra oltre 12.000 modelli di un catalogo Amazon fermo al 2023.',
    en: 'Tell us in your own words. We search over 12,000 models from an Amazon catalog that stops at 2023.',
    es: 'Cuéntanoslo con tus palabras. Buscamos entre más de 12.000 modelos de un catálogo de Amazon que llega hasta 2023.',
    fr: "Dites-le avec vos mots. Nous cherchons parmi plus de 12 000 modèles d'un catalogue Amazon arrêté à 2023.",
    de: 'Sag es in eigenen Worten. Wir suchen in über 12.000 Modellen aus einem Amazon-Katalog mit Stand 2023.'
};

const categorySubtitleByLanguage = {
    it: "Scegli l'uso principale e, se vuoi, un secondo uso.",
    en: 'Pick the main use and, if you like, a second one.',
    es: 'Elige el uso principal y, si quieres, un segundo uso.',
    fr: "Choisissez l'usage principal et, si vous voulez, un second.",
    de: 'Wähle die Hauptnutzung und, wenn du magst, eine zweite.'
};

const COPY = {
    it: { field: 'Descrivi il laptop che cerchi', search: 'Cerca', related: 'Aggiungi alla ricerca', byCategory: 'Preferisci scegliere per categoria?', byWords: 'Torna alla ricerca a parole', detected: 'Dalla tua richiesta', add: 'Aggiungi', selectTag: 'Aggiungi un uso', allActive: 'Hai già aggiunto tutti gli usi', remove: 'Rimuovi' },
    en: { field: 'Describe the laptop you want', search: 'Search', related: 'Add to your search', byCategory: 'Rather choose by category?', byWords: 'Back to searching in words', detected: 'From your request', add: 'Add', selectTag: 'Add a use', allActive: 'All uses are already added', remove: 'Remove' },
    es: { field: 'Describe el portátil que buscas', search: 'Buscar', related: 'Añadir a la búsqueda', byCategory: '¿Prefieres elegir por categoría?', byWords: 'Volver a la búsqueda con palabras', detected: 'De tu petición', add: 'Añadir', selectTag: 'Añadir un uso', allActive: 'Ya has añadido todos los usos', remove: 'Quitar' },
    fr: { field: "Décrivez l'ordinateur recherché", search: 'Rechercher', related: 'Ajouter à la recherche', byCategory: 'Plutôt choisir par catégorie ?', byWords: 'Revenir à la recherche libre', detected: 'Dans votre demande', add: 'Ajouter', selectTag: 'Ajouter un usage', allActive: 'Tous les usages sont déjà ajoutés', remove: 'Retirer' },
    de: { field: 'Beschreibe den gesuchten Laptop', search: 'Suchen', related: 'Zur Suche hinzufügen', byCategory: 'Lieber nach Kategorie wählen?', byWords: 'Zurück zur freien Suche', detected: 'Aus deiner Anfrage', add: 'Hinzufügen', selectTag: 'Nutzung hinzufügen', allActive: 'Alle Nutzungen sind bereits hinzugefügt', remove: 'Entfernen' }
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
    textareaRef,
    selectedCategories,
    handleCategorySelect,
    detectedTags,
    onRemoveTag,
    onAddTag,
    onSubmit,
    onSelectSuggestion,
    activeFilters = [],
    onRemoveFilter
}: SearchModeSectionProps) => {
    const supportedLanguage = toSupportedLanguage(language);
    const availableTags = ALL_TAGS.filter(
        (tag) => !detectedTags.some((active) => active.id === tag.id)
    );
    const copy = COPY[supportedLanguage];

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
        const words = queryLower.split(/\s+/).filter(w => w.length >= 3);
        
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
        }).slice(0, 4);
    })();

    const isSemantic = searchMode === 'semantic';

    return (
        <>
            <div className="full-bleed py-10 text-white [--ring:white] sm:py-16">
                <div className="flex items-center justify-between gap-12">
                    <div className={`w-full min-w-0 space-y-6 ${isSemantic ? 'max-w-3xl' : ''}`}>
                        <div>
                            <h1 className="text-[2.25rem] leading-[1.08] font-bold tracking-[-0.02em] sm:text-[3.25rem]">
                                {titleByLanguage[supportedLanguage]}
                            </h1>
                            <p className="mt-3 max-w-xl sm:text-lg">
                                {(isSemantic ? subtitleByLanguage : categorySubtitleByLanguage)[supportedLanguage]}
                            </p>
                        </div>

                        {isSemantic ? (
                            <>
                                <div className="rounded-lg bg-card text-card-foreground [--ring:var(--foreground)] focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-white">
                                    <textarea
                                        ref={textareaRef}
                                        id="semantic-search-textarea"
                                        name="semantic-query"
                                        aria-label={copy.field}
                                        rows={2}
                                        maxLength={500}
                                        className="block max-h-[180px] w-full resize-none overflow-hidden bg-transparent px-5 pt-5 pb-1 text-lg leading-normal placeholder:text-muted-foreground focus-visible:outline-none"
                                        placeholder={PLACEHOLDERS[supportedLanguage]}
                                        value={semanticQuery}
                                        onChange={(event) => setSemanticQuery(event.target.value)}
                                    />
                                    <div className="flex items-center gap-1 p-2.5 pl-5">
                                        <span className="type-data mr-auto text-xs text-muted-foreground">{semanticQuery.length}/500</span>
                                        {semanticQuery && (
                                            <Button variant="ghost" size="icon" onClick={() => setSemanticQuery('')} aria-label="Clear search">
                                                <X />
                                            </Button>
                                        )}
                                        {speechSupported && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={toggleListening}
                                                aria-pressed={isListening}
                                                className={isListening ? 'text-destructive' : undefined}
                                                aria-label={isListening ? "Stop listening" : "Start voice search"}
                                                title={isListening ? "Stop listening" : "Start voice search"}
                                            >
                                                {isListening ? <MicOff /> : <Mic />}
                                            </Button>
                                        )}
                                        <Button onClick={onSubmit} size="lg" className="ml-1">
                                            {copy.search}
                                        </Button>
                                    </div>
                                </div>

                                <SearchSuggestions language={language} t={t} onSelect={onSelectSuggestion} />
                            </>
                        ) : (
                            <CategorySelector
                                selectedCategories={selectedCategories}
                                handleCategorySelect={handleCategorySelect}
                            />
                        )}

                        <Button
                            variant="link"
                            size="inline"
                            className="text-white"
                            onClick={() => setSearchMode(isSemantic ? 'classic' : 'semantic')}
                        >
                            {isSemantic ? copy.byCategory : copy.byWords}
                        </Button>
                    </div>

                    {isSemantic && <HeroIllustration className="hidden w-80 shrink-0 lg:block" />}
                </div>
            </div>

            {isSemantic && (
                <div className="space-y-5 empty:hidden">
                    <IntentChips
                        detectedTags={detectedTags}
                        availableTags={availableTags}
                        onRemoveTag={onRemoveTag}
                        onAddTag={onAddTag}
                        activeFilters={activeFilters}
                        onRemoveFilter={onRemoveFilter}
                        labels={copy}
                    />

                    {suggestedTags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            <span className="text-muted-foreground">{copy.related}</span>
                            {suggestedTags.map(tag => (
                                <button
                                    key={tag.id}
                                    type="button"
                                    onClick={() => {
                                        onAddTag(tag);
                                        textareaRef.current?.focus();
                                    }}
                                    className="inline-flex min-h-8 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
                                >
                                    <Plus className="size-3.5" />
                                    {tag.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </>
    );
};

export default SearchModeSection;
