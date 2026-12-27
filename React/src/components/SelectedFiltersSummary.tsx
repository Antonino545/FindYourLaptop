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
        store?: string;
        budget: { min: number; max: number };
    };
}

const SelectedFiltersSummary: FC<SelectedFiltersSummaryProps> = ({ selectedCategories, categories, filters }) => {
    const { t } = useLanguage();

    const categoryTitle = (id: string) => t(categories.find((c) => c.id === id)?.titleKey || '');
    const entries: { label: string; value: string }[] = [];

    if (selectedCategories.primary) {
        entries.push({ label: t('primaryUsage'), value: categoryTitle(selectedCategories.primary) });
    }
    if (selectedCategories.secondary) {
        entries.push({ label: t('secondaryUsage'), value: categoryTitle(selectedCategories.secondary) });
    }
    Object.entries(filters).forEach(([key, value]) => {
        if (key === 'budget' || !value) return;
        entries.push({
            label: t(key + 'Label'),
            value: getDisplayValue(key, String(value).replace("-", ""), t)
        });
    });

    if (entries.length === 0) return null;

    entries.push({ label: t('budget'), value: `€${filters.budget.max.toLocaleString()}` });

    return (
        <dl className="flex flex-wrap gap-x-8 gap-y-3 border-t py-5 text-sm">
            {entries.map(({ label, value }) => (
                <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                </div>
            ))}
        </dl>
    );
};

export default SelectedFiltersSummary;
