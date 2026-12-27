import type { CSSProperties, FC } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { BUDGET_TIERS, type Budget } from '../utils/budgetTier';
import { Chip } from './ui/chip';

export interface BudgetSelectorProps {
    filters: {
        budget: Budget;
    };
    handleBudgetChange: (type: string, value: string) => void;
}

const CHIP_LABELS: Record<string, Record<string, string>> = {
    affordable: {
        it: "Economico",
        en: "Affordable",
        es: "Económico",
        fr: "Économique",
        de: "Günstig"
    },
    intermediate: {
        it: "Intermedio",
        en: "Intermediate",
        es: "Intermedio",
        fr: "Intermédiaire",
        de: "Mittel"
    },
    premium: {
        it: "Premium",
        en: "Premium",
        es: "Premium",
        fr: "Premium",
        de: "Premium"
    },
    professional: {
        it: "Professionale",
        en: "Professional",
        es: "Profesional",
        fr: "Professionnel",
        de: "Professionell"
    }
};

const CHIP_DESCRIPTIONS: Record<string, Record<string, string>> = {
    affordable: {
        it: "Ideale per compiti quotidiani, scuola e navigazione.",
        en: "Ideal for everyday tasks, school, and web browsing.",
        es: "Ideal para tareas cotidianas, escuela y navegación.",
        fr: "Idéal pour les tâches quotidiennes, l'école et la navigation.",
        de: "Ideal für alltägliche Aufgaben, Schule und Surfen."
    },
    intermediate: {
        it: "Ottimo per ufficio, studio avanzato e intrattenimento.",
        en: "Great for office, advanced study, and multimedia.",
        es: "Excelente para oficina, estudio avanzado y multimedia.",
        fr: "Excellent pour le bureau, l'étude avancée et le multimédia.",
        de: "Sehr gut für Büro, fortgeschrittenes Studium und Multimedia."
    },
    premium: {
        it: "Consigliato per creazione di contenuti e gaming di buon livello.",
        en: "Recommended for content creation and solid gaming.",
        es: "Recomendado para creación de contenidos y buen gaming.",
        fr: "Recommandé pour la création de contenu et le bon gaming.",
        de: "Empfohlen für die Erstellung von Inhalten und gutes Gaming."
    },
    professional: {
        it: "Prestazioni professionali assolute e gaming senza compromessi.",
        en: "Absolute professional performance and hardcore gaming.",
        es: "Rendimiento profesional absoluto y gaming extremo.",
        fr: "Performances professionnelles absolues et gaming ultime.",
        de: "Absolute professionelle Leistung und kompromissloses Gaming."
    }
};

const BudgetSelector: FC<BudgetSelectorProps> = ({ filters, handleBudgetChange }) => {
    const { language, t } = useLanguage();

    const getBudgetLabel = (max: number) => {
        const lang = language || 'en';
        switch (lang) {
            case 'it': return `Fino a €${max}`;
            case 'es': return `Hasta €${max}`;
            case 'fr': return `Jusqu'à €${max}`;
            case 'de': return `Bis €${max}`;
            default: return `Up to €${max}`;
        }
    };

    // The slider starts at the top, which is "no limit" and not a choice of the priciest tier
    const { max, tierFrom } = filters.budget;
    const activePresetKey = tierFrom || max < 3000
        ? BUDGET_TIERS.find(tier => tier.max === max)?.key
        : undefined;

    return (
        <div className="grid gap-x-10 gap-y-4 py-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div>
                <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="budget-range" className="font-semibold">
                        {t('budgetQuestion')}
                    </label>
                    <span className="type-data font-semibold">
                        {getBudgetLabel(filters.budget.max)}
                    </span>
                </div>
                <input
                    id="budget-range"
                    type="range"
                    min="50"
                    max="3000"
                    step="50"
                    value={filters.budget.max}
                    onChange={(e) => {
                        handleBudgetChange('min', '1');
                        handleBudgetChange('max', e.target.value);
                        handleBudgetChange('tierFrom', '0');
                    }}
                    style={{ '--range-fill': `${((filters.budget.max - 50) / 2950) * 100}%` } as CSSProperties}
                    className="range-slider mt-1"
                />
            </div>

            <div className="flex flex-wrap gap-2">
                {BUDGET_TIERS.map(preset => (
                    <Chip
                        key={preset.key}
                        selected={activePresetKey === preset.key}
                        onClick={() => {
                            handleBudgetChange('min', '1');
                            handleBudgetChange('max', preset.max.toString());
                            handleBudgetChange('tierFrom', preset.from.toString());
                        }}
                    >
                        {CHIP_LABELS[preset.key][language] || CHIP_LABELS[preset.key]['en']}
                    </Chip>
                ))}
            </div>

            {activePresetKey && (
                <p className="-mt-1 text-sm text-muted-foreground lg:col-span-2">
                    {CHIP_DESCRIPTIONS[activePresetKey][language] || CHIP_DESCRIPTIONS[activePresetKey]['en']}
                </p>
            )}
        </div>
    );
};

export default BudgetSelector;
