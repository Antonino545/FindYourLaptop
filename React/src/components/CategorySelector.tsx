import { type FC } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { CategoryData } from '../lib/CategoryData';
import { cn } from '@/lib/utils';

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
        <div className="space-y-4">
            {/* Selection is ordered: the prompt always names the choice the next click will make */}
            <p className="font-semibold">
                {t(selectedCategories.primary ? 'select_secondary_usage' : 'select_primary_usage')}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
                {CategoryData.categories.map(category => {
                    const isPrimary = selectedCategories.primary === category.id;
                    const isSecondary = selectedCategories.secondary === category.id;

                    return (
                        <button
                            key={category.id}
                            type="button"
                            aria-pressed={isPrimary || isSecondary}
                            className={cn(
                                'relative flex flex-col items-start rounded-md border bg-card p-4 pr-10 text-left transition-colors duration-150',
                                isPrimary || isSecondary ? 'border-foreground ring-1 ring-foreground' : 'hover:border-foreground'
                            )}
                            onClick={() => handleCategorySelect(category.id)}
                        >
                            <span className="font-semibold">{t(category.titleKey)}</span>
                            <span className="mt-0.5 text-sm text-muted-foreground">{t(category.descriptionKey)}</span>
                            {(isPrimary || isSecondary) && (
                                <span
                                    className={cn(
                                        'absolute top-3 right-3 flex size-6 items-center justify-center rounded-sm border border-foreground text-xs font-bold',
                                        isPrimary ? 'bg-foreground text-background' : 'bg-card text-foreground'
                                    )}
                                >
                                    {isPrimary ? '1' : '2'}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default CategorySelector;
