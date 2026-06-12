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
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-gradient-to-b from-[#1e1e2e]/90 to-[#11111b]/95 backdrop-blur-md border border-[#cba6f7]/20 shadow-[0_12px_40px_rgba(0,0,0,0.5),_0_0_20px_rgba(203,166,247,0.1)] rounded-2xl md:rounded-full px-4 py-3 md:px-6 md:py-4 flex flex-col md:flex-row items-center gap-3 md:gap-6 animate-in slide-in-from-bottom-10 duration-500 ease-out w-[calc(100vw-3rem)] md:w-auto max-w-lg md:max-w-none hover:border-[#cba6f7]/30 transition-all duration-300">
            <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-[#cba6f7] animate-pulse" />
                <span className="text-sm font-bold text-[#cdd6f4]">
                    {comparisonList.length} {t('comparisonBarText')}
                </span>
            </div>
            
            <div className="flex items-center gap-2">
                {comparisonList.map((item, idx) => (
                    <div key={idx} className="relative w-8 h-8 rounded-full bg-white p-1 border border-[#313244] flex items-center justify-center">
                        <img src={item.Images} alt={item.Title} className="max-w-full max-h-full object-contain" />
                        <button
                            onClick={() => handleToggleCompare(item)}
                            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#f38ba8] text-[#11111b] flex items-center justify-center text-[10px] font-bold shadow-md hover:bg-[#eba0ac] transition-colors"
                            title={t('close')}
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
                <button
                    onClick={() => setShowComparisonModal(true)}
                    className="flex-1 md:flex-none bg-[#cba6f7] hover:bg-[#b4befe] text-[#1e1e2e] font-bold text-xs px-4 py-2 rounded-xl shadow-md transition duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                >
                    {t('comparisonCompareBtn')}
                </button>
                <button
                    onClick={handleClearComparison}
                    className="flex-1 md:flex-none bg-transparent hover:bg-[#313244] text-[#a6adc8] hover:text-[#cdd6f4] font-semibold text-xs px-3 py-2 rounded-xl border border-[#313244] transition duration-200"
                >
                    {t('comparisonClear')}
                </button>
            </div>
        </div>
    );
}
