import React, { useState } from 'react';
import { Monitor, Search } from 'lucide-react';
import { INSPIRING_PROMPTS } from '@/lib/InspiringPrompts.ts';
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
}

const titleByLanguage = {
    it: 'Trova il laptop perfetto',
    es: 'Encuentra el portátil perfecto',
    fr: 'Trouvez le portable parfait',
    de: 'Finde den perfekten Laptop',
    en: 'Find the perfect laptop'
};

const helperByLanguage = {
    it: 'Descrivi liberamente le tue esigenze',
    en: 'Describe your needs freely',
    es: 'Describe libremente tus necesidades',
    fr: 'Décrivez librement vos besoins',
    de: 'Beschreibe deine Anforderungen frei'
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
    onAddTag
}: SearchModeSectionProps) => {
    const supportedLanguage = toSupportedLanguage(language);
    const [showAddTagDropdown, setShowAddTagDropdown] = useState(false);
    const availableTags = ALL_TAGS.filter(
        (tag) => !detectedTags.some((active) => active.id === tag.id)
    );

    return (
        <div className="space-y-4">
            <div className="text-center">
                <h2 className="text-2xl font-semibold text-white">
                    {titleByLanguage[supportedLanguage]}
                </h2>
            </div>

            <div className="bg-[#181825]/90 p-1 rounded-full flex items-center border border-[#313244]/80 shadow-lg relative w-full h-[48px] select-none">
                <div
                    className={`absolute top-1 bottom-1 rounded-full bg-[#cba6f7] transition-all duration-300 ease-in-out ${
                        searchMode === 'semantic'
                            ? 'left-1 w-[calc(50%-6px)]'
                            : 'left-[calc(50%+2px)] w-[calc(50%-6px)]'
                    }`}
                />

                <button
                    type="button"
                    onClick={() => setSearchMode('semantic')}
                    className={`flex-1 h-full z-10 font-bold text-sm transition-all duration-300 flex items-center justify-center space-x-1.5 cursor-pointer border-0 bg-transparent outline-none focus:outline-none ${
                        searchMode === 'semantic'
                            ? 'text-[#1e1e2e]'
                            : 'text-[#a6adc8] hover:text-[#cdd6f4]'
                    }`}
                >
                    <Search className="w-4 h-4" />
                    <span>{language === 'it' ? 'Ricerca AI' : language === 'es' ? 'Búsqueda AI' : language === 'fr' ? 'Recherche IA' : language === 'de' ? 'KI-Suche' : 'AI Search'}</span>
                </button>

                <button
                    type="button"
                    onClick={() => setSearchMode('classic')}
                    className={`flex-1 h-full z-10 font-bold text-sm transition-all duration-300 flex items-center justify-center space-x-1.5 cursor-pointer border-0 bg-transparent outline-none focus:outline-none ${
                        searchMode === 'classic'
                            ? 'text-[#1e1e2e]'
                            : 'text-[#a6adc8] hover:text-[#cdd6f4]'
                    }`}
                >
                    <Monitor className="w-4 h-4" />
                    <span>{language === 'it' ? 'Categorie' : language === 'es' ? 'Categorías' : language === 'fr' ? 'Catégories' : language === 'de' ? 'Kategorien' : 'Categories'}</span>
                </button>
            </div>

            {searchMode === 'semantic' ? (
                <div className="space-y-4">
                    <div className="grid grid-cols-[auto_1fr_auto] items-end bg-[#1e1e2e]/60 border border-[#313244]/80 focus-within:border-[#cba6f7]/80 rounded-[20px] px-4 py-3 shadow-inner focus-within:shadow-[0_0_20px_rgba(203,166,247,0.08)] transition-all duration-300 backdrop-blur-md">
                        <div className="shrink-0 h-8 w-8 flex items-center justify-center text-[#cba6f7] mb-1">
                            <Search className="w-5 h-5" />
                        </div>
                        <textarea
                            ref={textareaRef}
                            rows={1}
                            maxLength={500}
                            className="w-full min-w-0 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-[#cdd6f4] placeholder-[#a6adc8]/50 text-base resize-none overflow-hidden py-1.5 px-3 leading-normal min-h-[40px] max-h-[180px] break-words placeholder:whitespace-nowrap placeholder:truncate"
                            placeholder={PLACEHOLDERS[supportedLanguage][placeholderIndex] || 'Search...'}
                            value={semanticQuery}
                            onChange={(event) => setSemanticQuery(event.target.value)}
                        />
                        {semanticQuery && (
                            <button
                                onClick={() => setSemanticQuery('')}
                                className="p-1.5 text-[#a6adc8] hover:text-[#f38ba8] rounded-full hover:bg-[#313244]/80 transition-all hover:rotate-90 cursor-pointer mb-0.5 border-0"
                                type="button"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>

                    <div className="flex justify-between items-center px-2 text-xs md:text-sm text-[#cdd6f4] select-none mt-2">
                        <span className="font-extrabold">{semanticQuery.length}/500</span>
                        <span className="font-medium">{helperByLanguage[supportedLanguage]}</span>
                    </div>

                    <div className="relative">
                        <IntentChips
                            detectedTags={detectedTags}
                            onRemoveTag={onRemoveTag}
                            onAddTag={() => setShowAddTagDropdown(true)}
                        />
                        {showAddTagDropdown && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setShowAddTagDropdown(false)} />
                                <div className="absolute left-0 mt-1 z-20 w-56 rounded-xl border border-[#313244] bg-[#181825]/95 p-1.5 shadow-2xl backdrop-blur-md">
                                    <div className="px-2.5 py-1 text-[10px] font-extrabold text-[#585b70] uppercase tracking-wider select-none">
                                        Select tag to add
                                    </div>
                                    <div className="max-h-48 overflow-y-auto space-y-0.5 mt-1 scrollbar-thin">
                                        {availableTags.map((tag) => (
                                            <button
                                                key={tag.id}
                                                type="button"
                                                onClick={() => {
                                                    onAddTag(tag);
                                                    setShowAddTagDropdown(false);
                                                }}
                                                className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#cdd6f4] hover:bg-[#313244]/80 hover:text-[#cba6f7] transition-all flex items-center gap-2 cursor-pointer border-0 bg-transparent"
                                            >
                                                <span>{tag.emoji}</span>
                                                <span>{tag.label}</span>
                                            </button>
                                        ))}
                                        {availableTags.length === 0 && (
                                            <div className="px-2.5 py-2 text-xs font-medium text-[#585b70] italic">
                                                All tags active
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex flex-col items-center">
                        <span className="text-[10px] text-[#a6adc8] font-extrabold mb-3.5 uppercase tracking-widest">{t('trySearching')}</span>
                        <div className="w-full overflow-hidden relative py-1 bg-[#1e1e2e]/30 rounded-xl border border-[#313244]/40">
                            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[#181825] to-transparent z-10 pointer-events-none" />
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#181825] to-transparent z-10 pointer-events-none" />

                            <div className="flex items-center space-x-2.5 animate-scroll-right whitespace-nowrap">
                                {[...INSPIRING_PROMPTS, ...INSPIRING_PROMPTS].map((prompt, index) => {
                                    const queryText = language === 'it' ? prompt.queryIT : prompt.queryEN;
                                    return (
                                        <button
                                            key={`wizard-prompt-${index}`}
                                            type="button"
                                            onClick={() => setSemanticQuery(queryText)}
                                            className="px-3.5 py-2 rounded-full text-xs font-bold bg-[#313244]/60 border border-[#45475a]/50 text-[#cdd6f4] hover:bg-[#313244] hover:border-[#cba6f7]/50 hover:text-[#cba6f7] hover:scale-105 transition-all duration-300 flex items-center space-x-1.5 shrink-0 cursor-pointer"
                                        >
                                            <span>{prompt.emoji}</span>
                                            <span>{t(prompt.textKey)}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <CategorySelector
                    selectedCategories={selectedCategories}
                    handleCategorySelect={handleCategorySelect}
                />
            )}

        </div>
    );
};

export default SearchModeSection;
