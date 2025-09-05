import type { FC } from 'react';

export interface SelectedFiltersSummaryProps {
    selectedCategories: {
        primary: string | null;
        secondary: string | null;
    };
    categories: Array<{ id: string; title: string }>;
    filters: {
        os: string;
        ram: string;
        storage: string;
        processor: string;
        graphics: string;
        budget: { min: number; max: number };
    };
}

const SelectedFiltersSummary: FC<SelectedFiltersSummaryProps> = ({ selectedCategories, categories, filters }) => (
    (selectedCategories.primary || selectedCategories.secondary || Object.values(filters).some(v => v !== '' && typeof v !== 'object')) && (
        <div className="mt-8 p-6 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
            <h3 className="text-lg font-bold text-white mb-4">Filtri selezionati:</h3>
            <div className="flex flex-wrap gap-2">
                {selectedCategories.primary && (
                    <span className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-4 py-2 rounded-full text-sm font-medium">
                        Principale: {categories.find((c) => c.id === selectedCategories.primary)?.title}
                    </span>
                )}
                {selectedCategories.secondary && (
                    <span className="bg-gradient-to-r from-blue-400 to-cyan-500 text-white px-4 py-2 rounded-full text-sm font-medium">
                        Secondario: {categories.find((c) => c.id === selectedCategories.secondary)?.title}
                    </span>
                )}
                {Object.entries(filters).map(([key, value]) => {
                    if (key === 'budget') return null;
                    if (value && value !== '') {
                        return (
                            <span key={key} className="bg-purple-500 text-white px-4 py-2 rounded-full text-sm font-medium">
                                {key}: {String(value)}
                            </span>
                        );
                    }
                    return null;
                })}
                <span className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-medium">
                    €{filters.budget.min} - €{filters.budget.max}
                </span>
            </div>
        </div>
    )
);

export default SelectedFiltersSummary;
