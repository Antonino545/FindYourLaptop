import { Brain, X } from 'lucide-react';
import { getDisplayValue } from '../../lib/displayMaps';
import { detectSemanticFilters, detectBudgetFilter, stripBudgetFromQuery, stripFilterFromQuery } from './semanticQuery';
import type { WizardFilters } from './types';

interface IntentSummaryProps {
    language: string;
    t: (key: string) => string;
    semanticQuery: string;
    setSemanticQuery: (query: string) => void;
    filters: WizardFilters;
    handleFilterChange: (filterType: string, value: string) => void;
    handleBudgetChange: (type: string, value: string) => void;
}

const labels = {
    it: {
        title: 'Ho capito questo',
        empty: 'Scrivi cosa ti serve e mostrerò qui le preferenze rilevate.',
        specs: 'Specifiche rilevate',
        filtered: 'Filtri attivi',
        remove: 'Rimuovi'
    },
    en: {
        title: 'I understood this',
        empty: 'Describe what you need and I will show the detected preferences here.',
        specs: 'Detected specs',
        filtered: 'Active filters',
        remove: 'Remove'
    },
    es: {
        title: 'He entendido esto',
        empty: 'Describe lo que necesitas y mostraré aquí las preferencias detectadas.',
        specs: 'Especificaciones detectadas',
        filtered: 'Filtros activos',
        remove: 'Quitar'
    },
    fr: {
        title: "J'ai compris ceci",
        empty: 'Décrivez vos besoins et les préférences détectées apparaîtront ici.',
        specs: 'Spécifications détectées',
        filtered: 'Filtres actifs',
        remove: 'Retirer'
    },
    de: {
        title: 'Ich habe das verstanden',
        empty: 'Beschreibe, was du brauchst, und ich zeige hier die erkannten Präferenzen.',
        specs: 'Erkannte Spezifikationen',
        filtered: 'Aktive Filter',
        remove: 'Entfernen'
    }
};

const supportedLanguage = (language: string) => (
    language === 'it' || language === 'es' || language === 'fr' || language === 'de' ? language : 'en'
);

const filterLabel = (filterType: string, value: string, t: (key: string) => string) => {
    if (filterType === 'budgetMax') return `Max Budget: ${value}€`;
    if (filterType === 'os') return getDisplayValue('os', value, t);
    if (filterType === 'ram') return `${value}GB RAM`;
    if (filterType === 'storage') return value.toUpperCase();
    if (filterType === 'processor') return value.replace('ryzen', 'Ryzen ').replace(/^i/, 'Intel i');
    if (filterType === 'gpuType') return value === 'dedicated' ? 'Dedicated GPU' : 'Integrated GPU';
    return value.charAt(0).toUpperCase() + value.slice(1);
};

const IntentSummary = ({
    language,
    t,
    semanticQuery,
    setSemanticQuery,
    filters,
    handleFilterChange,
    handleBudgetChange
}: IntentSummaryProps) => {
    const copy = labels[supportedLanguage(language)];
    const detectedFilters = detectSemanticFilters(semanticQuery);
    const detectedBudget = detectBudgetFilter(semanticQuery);
    const detectedEntries = [
        ...Object.entries(detectedFilters).filter(([, value]) => value),
        ...(detectedBudget !== null ? [['budgetMax', detectedBudget.toString()]] : [])
    ];
    const activeEntries = [
        ...Object.entries({
            os: filters.os,
            ram: filters.ram,
            storage: filters.storage,
            processor: filters.processor,
            brand: filters.brand,
            gpuType: filters.gpuType
        }).filter(([, value]) => value),
        ...(filters.budget.max < 3000 ? [['budgetMax', filters.budget.max.toString()]] : [])
    ];
    const hasSignal = detectedEntries.length > 0 || activeEntries.length > 0;

    if (!hasSignal) {
        return null;
    }

    return (
        <div className="mt-6 p-4 md:p-5 rounded-2xl border border-[#313244]/80 bg-[#1e1e2e]/45 shadow-lg shadow-black/5">
            <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[#89dceb]/15 border border-[#89dceb]/25 text-[#89dceb] shrink-0">
                    <Brain className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <h4 className="text-sm sm:text-base font-extrabold text-white">{copy.title}</h4>
                    <div className="mt-3 space-y-3">
                        {detectedEntries.length > 0 && (
                            <div>
                                <div className="text-[10px] uppercase tracking-wider text-[#a6adc8] font-extrabold mb-2">{copy.specs}</div>
                                <div className="flex flex-wrap gap-2">
                                    {detectedEntries.map(([filterType, value]) => (
                                        <span
                                            key={`detected-${filterType}`}
                                            className="px-2.5 py-1 rounded-lg bg-[#a6e3a1]/12 text-[#a6e3a1] border border-[#a6e3a1]/25 text-[10px] sm:text-xs font-extrabold"
                                        >
                                            {filterLabel(filterType, value, t)}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeEntries.length > 0 && (
                            <div>
                                <div className="text-[10px] uppercase tracking-wider text-[#a6adc8] font-extrabold mb-2">{copy.filtered}</div>
                                <div className="flex flex-wrap gap-2">
                                    {activeEntries.map(([filterType, value]) => (
                                        <button
                                            key={`active-${filterType}`}
                                            type="button"
                                            onClick={() => {
                                                if (filterType === 'budgetMax') {
                                                    handleBudgetChange('max', '3000');
                                                    const newQuery = stripBudgetFromQuery(semanticQuery);
                                                    setSemanticQuery(newQuery);
                                                } else {
                                                    handleFilterChange(filterType, '');
                                                    const newQuery = stripFilterFromQuery(semanticQuery, filterType, value);
                                                    setSemanticQuery(newQuery);
                                                }
                                            }}
                                            className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#313244]/70 hover:bg-[#45475a]/70 text-[#cdd6f4] border border-[#45475a]/60 hover:border-[#f38ba8]/40 text-[10px] sm:text-xs font-extrabold transition-colors cursor-pointer"
                                            aria-label={`${copy.remove} ${filterType}`}
                                        >
                                            <span>{filterLabel(filterType, value, t)}</span>
                                            <X className="w-3 h-3 text-[#a6adc8] group-hover:text-[#f38ba8]" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IntentSummary;
