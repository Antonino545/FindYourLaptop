import type { Laptop } from '../types/Laptop';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Button } from './ui/button';

interface Props {
    comparisonList: Laptop[];
    handleToggleCompare: (laptop: Laptop) => void;
    handleClearComparison: () => void;
    setShowComparisonModal: (show: boolean) => void;
}

export default function FloatingComparisonBar({
    comparisonList,
    handleToggleCompare,
    handleClearComparison,
    setShowComparisonModal
}: Props) {
    const { t } = useLanguage();

    if (comparisonList.length === 0) return null;

    return (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card animate-in slide-in-from-bottom-4 duration-200">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
                <ul className="flex items-center gap-2">
                    {comparisonList.map(item => (
                        <li key={item.Product_code}>
                            <button
                                type="button"
                                onClick={() => handleToggleCompare(item)}
                                className="group relative flex size-11 items-center justify-center rounded-md border bg-white p-1"
                                title={`${t('close')}: ${item.Title}`}
                            >
                                <img src={item.Images || undefined} alt="" className="max-h-full max-w-full object-contain" />
                                <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-sm bg-foreground text-background">
                                    <X className="size-3" />
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
                <p className="type-data text-sm">
                    <strong>{comparisonList.length}</strong> {t('comparisonBarText')}
                </p>
                <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
                    <Button variant="ghost" className="flex-1" onClick={handleClearComparison}>
                        {t('comparisonClear')}
                    </Button>
                    <Button className="flex-1" onClick={() => setShowComparisonModal(true)}>
                        {t('comparisonCompareBtn')}
                    </Button>
                </div>
            </div>
        </div>
    );
}
