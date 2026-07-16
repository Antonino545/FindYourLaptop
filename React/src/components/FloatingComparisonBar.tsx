import type { Laptop } from '../types/Laptop';
import { useLanguage } from '../context/LanguageContext';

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
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-background/95 backdrop-blur-md border border-border shadow-lg rounded-md px-4 py-3 flex flex-col md:flex-row items-center gap-3 md:gap-6 animate-in slide-in-from-bottom-10 duration-500 ease-out w-[calc(100vw-3rem)] md:w-auto max-w-lg md:max-w-none hover:border-primary/50 transition-all duration-300">
            <div className="flex items-center gap-2 font-mono text-xs">
                <span className="flex h-2 w-2 rounded-full bg-primary" />
                <span className="font-semibold text-foreground">
                    {comparisonList.length} {t('comparisonBarText')}
                </span>
            </div>
            
            <div className="flex items-center gap-2">
                {comparisonList.map((item, idx) => (
                    <div key={idx} className="relative w-8 h-8 rounded-sm bg-white p-1 border border-border flex items-center justify-center">
                        <img src={item.Images} alt={item.Title} className="max-w-full max-h-full object-contain" />
                        <button
                            onClick={() => handleToggleCompare(item)}
                            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-sm bg-destructive text-primary-foreground flex items-center justify-center text-[9px] font-semibold hover:bg-destructive/90 transition-colors"
                            title={t('close')}
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto font-mono">
                <button
                    onClick={() => setShowComparisonModal(true)}
                    className="flex-1 md:flex-none bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs px-4 py-2 rounded-md transition duration-150"
                >
                    {t('comparisonCompareBtn')}
                </button>
                <button
                    onClick={handleClearComparison}
                    className="flex-1 md:flex-none bg-transparent hover:bg-muted text-muted-foreground hover:text-foreground font-semibold text-xs px-3 py-2 rounded-md border border-border transition duration-150"
                >
                    {t('comparisonClear')}
                </button>
            </div>
        </div>
    );
}
