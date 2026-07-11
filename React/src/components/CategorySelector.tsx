import { type FC } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { CategoryData } from '../lib/CategoryData';

export interface CategorySelectorProps {
    selectedCategories: {
        primary: string | null;
        secondary: string | null;
    };
    handleCategorySelect: (categoryId: string) => void;
}

const CategorySelector: FC<CategorySelectorProps> = ({ selectedCategories, handleCategorySelect }) => {
    const { t } = useLanguage();

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-xs font-bold text-gray-300 mb-2 select-none uppercase tracking-wider">
                <div className="flex items-center space-x-2">
                    <div className="w-3.5 h-3.5 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"></div>
                    <span>{t('select_primary_usage')}</span>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="w-3.5 h-3.5 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full"></div>
                    <span>{t('select_secondary_usage')}</span>
                </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {CategoryData.categories.map(category => {
                    const isPrimary = selectedCategories.primary === category.id;
                    const isSecondary = selectedCategories.secondary === category.id;
                    let borderClass = 'border-border/80 bg-background/30 text-foreground hover:border-input/80 hover:bg-background/60';
                    if (isPrimary) {
                        borderClass = 'border-yellow-400 bg-yellow-500/10 shadow-[0_0_15px_rgba(250,204,21,0.15)] ring-2 ring-yellow-400/20 text-white';
                    } else if (isSecondary) {
                        borderClass = 'border-blue-400 bg-blue-500/10 shadow-[0_0_15px_rgba(96,165,250,0.15)] ring-2 ring-blue-400/20 text-white';
                    }

                    return (
                        <button
                            key={category.id}
                            type="button"
                            className={`relative flex flex-col items-center justify-center p-5 rounded-xl border transition-all duration-300 transform hover:scale-[1.03] cursor-pointer text-center select-none group ${borderClass}`}
                            onClick={() => handleCategorySelect(category.id)}
                        >
                            {(isPrimary || isSecondary) && (
                                <span className={`absolute top-2 right-2 px-1.5 py-0.5 text-[8px] font-extrabold rounded-full text-background uppercase tracking-wider ${
                                    isPrimary ? 'bg-yellow-400' : 'bg-blue-400'
                                }`}>
                                    {isPrimary ? '1st' : '2nd'}
                                </span>
                            )}
                            <span className="text-3.5xl mb-2 filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)]">{category.emoji}</span>
                            <span className="text-sm font-bold mb-1 leading-tight">{t(category.titleKey)}</span>
                            <span className="text-[10px] text-muted-foreground leading-tight line-clamp-1">{t(category.descriptionKey)}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default CategorySelector;
