import React, { type FC } from 'react';
import { useLanguage } from '../context/LanguageContext';

export interface Category {
    id: string;
    titleKey: string;
    descriptionKey: string;
    icon: React.ComponentType<never> ;
    color: string;
    emoji: string;
}

export interface CategorySelectorProps {
    selectedCategories: {
        primary: string | null;
        secondary: string | null;
    };
    handleCategorySelect: (categoryId: string) => void;
    categories: Category[];
}

const CategorySelector: FC<CategorySelectorProps> = ({ selectedCategories, handleCategorySelect, categories }) => {
    const { t } = useLanguage();
    return (
        <div className="mb-12">
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-white mb-4">
                   {t('find_laptop_heading')}
                </h2>
                <p className="text-sm sm:text-xl text-gray-300 max-w-full sm:max-w-2xl mx-auto">
                    {t('select_usage_instruction')}
                </p>
                <p className="text-sm sm:text-lg text-gray-400 max-w-full sm:max-w-2xl mx-auto mt-2">
                    {t('find_laptop_subheading')}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-lg text-gray-300">
                    <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"></div>
                        <span>{t('select_primary_usage')}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full"></div>
                        <span>{t('select_secondary_usage')}</span>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {categories.map(category => {
                    const isPrimary = selectedCategories.primary === category.id;
                    const isSecondary = selectedCategories.secondary === category.id;
                    let ringClass = '';
                    if (isPrimary) ringClass = 'ring-4 ring-yellow-400';
                    else if (isSecondary) ringClass = 'ring-4 ring-blue-400';

                    return (
                        <button
                            key={category.id}
                            type="button"
                            className={`relative flex flex-col items-center justify-center p-6 rounded-2xl shadow-lg bg-gradient-to-br ${category.color} transition-transform duration-150 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-500 ${ringClass}`}
                            onClick={() => handleCategorySelect(category.id)}
                        >
                            {/* Label for primary/secondary */}
                            {(isPrimary || isSecondary) && (
                                <span className={`absolute top-2 right-2 px-2 py-1 text-xs font-bold rounded-full text-white ${isPrimary ? 'bg-yellow-500' : 'bg-blue-500'}`}>
                    {isPrimary ? 'Primary' : 'Secondary'}
                </span>
                            )}

                            <span className="text-4xl mb-2">{category.emoji}</span>
                            <span className="text-xl font-bold text-white mb-1">{t(category.titleKey)}</span>
                            <span className="text-sm text-gray-200">{t(category.descriptionKey)}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default CategorySelector;







