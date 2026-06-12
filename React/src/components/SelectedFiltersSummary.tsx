import type { FC } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getDisplayValue } from '../lib/displayMaps';
import type { Category } from '../lib/CategoryData';

export interface SelectedFiltersSummaryProps {
    selectedCategories: {
        primary: string | null;
        secondary: string | null;
    };
    categories: Category[];
    filters: {
        os: string;
        ram: string;
        storage: string;
        processor: string;
        graphics: string;
        brand: string;
        gpuType: string;
        screenSize: string;
        feature: string;
        store: string;
        budget: { min: number; max: number };
    };
}

const SelectedFiltersSummary: FC<SelectedFiltersSummaryProps> = ({ selectedCategories, categories, filters }) => {
    const { t } = useLanguage();
    return (
        (selectedCategories.primary || selectedCategories.secondary || Object.values(filters).some(v => v !== '' && typeof v !== 'object')) && (
            <div className="mt-8 p-6 bg-[#1e1e2e]/80 backdrop-blur-md rounded-2xl border border-[#313244]">
                <h3 className="text-lg font-bold text-[#cdd6f4] mb-4">{t('advancedFilters')}</h3>
                <div className="flex flex-wrap gap-2">
                    {selectedCategories.primary && (
                        <span className="bg-gradient-to-r from-[#f9e2af] to-[#fab387] text-[#1e1e2e] px-4 py-2 rounded-full text-sm font-medium">
                            {t('primaryUsage')}: {t(categories.find((c) => c.id === selectedCategories.primary)?.titleKey || '')}
                        </span>
                    )}
                    {selectedCategories.secondary && (
                        <span className="bg-gradient-to-r from-[#89b4fa] to-[#cba6f7] text-[#1e1e2e] px-4 py-2 rounded-full text-sm font-medium">
                            {t('secondaryUsage')}: {t(categories.find((c) => c.id === selectedCategories.secondary)?.titleKey || '')}
                        </span>
                    )}
                    {Object.entries(filters).map(([key, value]) => {
                        if (key === 'budget') return null;
                        if (value && value !== '') {
                            const label = t(key + 'Label') || t(key);
                            const displayValue = getDisplayValue(key, String(value).replace("-",""), t);
                            return (
                                <span key={key} className="bg-[#cba6f7] text-[#1e1e2e] px-4 py-2 rounded-full text-sm font-medium">
                                    {label}: {displayValue}
                                </span>
                            );
                        }
                        return null;
                    })}
                    <span className="bg-[#a6e3a1] text-[#1e1e2e] px-4 py-2 rounded-full text-sm font-medium">
                        €{filters.budget.min} - €{filters.budget.max}
                    </span>
                </div>
            </div>
        )
    );
};

export default SelectedFiltersSummary;
