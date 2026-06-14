import { type FC } from 'react';
import { useLanguage } from '../context/LanguageContext';

export interface BudgetSelectorProps {
    filters: {
        budget: { min: number; max: number };
    };
    handleBudgetChange: (type: string, value: string) => void;
}

const BudgetSelector: FC<BudgetSelectorProps> = ({ filters, handleBudgetChange }) => {
    const { language, t } = useLanguage();

    const budgetPresets = [
        { key: 'affordable', max: 600 },
        { key: 'intermediate', max: 1200 },
        { key: 'premium', max: 2000 },
        { key: 'professional', max: 3000 }
    ];

    const chipLabels: Record<string, Record<string, string>> = {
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

    const chipDescriptions: Record<string, Record<string, string>> = {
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

    // Find if the current max exactly matches one of the presets
    const activePreset = budgetPresets.find(preset => filters.budget.max === preset.max);
    const activePresetKey = activePreset?.key;

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h3 className="text-base font-medium text-[#a6adc8]">
                    {t('budgetQuestion')}
                </h3>
                <span className="text-base font-bold text-[#cba6f7] bg-[#cba6f7]/10 px-3 py-1 rounded-lg">
                    {getBudgetLabel(filters.budget.max)}
                </span>
            </div>

            <div className="pt-2">
                <input
                    type="range"
                    min="1"
                    max="3000"
                    step="50"
                    value={filters.budget.max}
                    onChange={(e) => {
                        handleBudgetChange('min', '1');
                        handleBudgetChange('max', e.target.value);
                    }}
                    className="w-full h-1.5 bg-[#313244] rounded-lg appearance-none cursor-pointer accent-[#cba6f7]"
                />
            </div>

            <div className="space-y-2">
                {/* Updated Container: Grid on mobile, Flex on larger screens */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:justify-between pt-1">
                    {budgetPresets.map(preset => {
                        const isActive = filters.budget.max === preset.max;
                        const label = chipLabels[preset.key][language] || chipLabels[preset.key]['en'];
                        return (
                            <button
                                key={preset.key}
                                type="button"
                                onClick={() => {
                                    handleBudgetChange('min', '1');
                                    handleBudgetChange('max', preset.max.toString());
                                }}
                                // Updated Button: Take full grid cell width on mobile, auto width on larger screens
                                className={`w-full sm:w-auto text-center px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                                    isActive
                                        ? 'bg-[#cba6f7] text-[#1e1e2e] border-[#cba6f7] font-bold shadow-md shadow-[#cba6f7]/25'
                                        : 'bg-[#313244]/40 border-[#45475a]/50 text-[#cdd6f4] hover:border-[#cba6f7]/50 hover:bg-[#313244]/85'
                                }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>

                {activePresetKey && (
                    <p className="text-xs text-[#a6adc8] italic mt-2 animate-fade-in pl-1">
                        {chipDescriptions[activePresetKey][language] || chipDescriptions[activePresetKey]['en']}
                    </p>
                )}
            </div>
        </div>
    );
};

export default BudgetSelector;