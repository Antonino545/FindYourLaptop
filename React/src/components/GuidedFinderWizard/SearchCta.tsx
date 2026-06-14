import { Search } from 'lucide-react';
import { toSupportedLanguage } from './constants';

interface SearchCtaProps {
    t: (key: string) => string;
    language: string;
    isVisible: boolean;
    liveCount: number | null;
    isCounting: boolean;
    loading: boolean;
    resetSpecs: () => void;
    triggerSearch: () => void;
}

const countingLabel = {
    it: 'Calcolo...',
    en: 'Calculating...',
    es: 'Calculando...',
    fr: 'Calcul...',
    de: 'Berechnen...'
};

const resultLabel = {
    it: (count: number) => `Trova ${count} portatili →`,
    en: (count: number) => `Find ${count} laptops →`,
    es: (count: number) => `Buscar ${count} portátiles →`,
    fr: (count: number) => `Trouver ${count} ordinateurs →`,
    de: (count: number) => `${count} Laptops finden →`
};

const SearchCta = ({
    t,
    language,
    isVisible,
    liveCount,
    isCounting,
    loading,
    resetSpecs,
    triggerSearch
}: SearchCtaProps) => {
    const supportedLanguage = toSupportedLanguage(language);

    return (
        <div
            className={`transition-all duration-300 ease-out transform ${
                isVisible
                    ? 'opacity-100 translate-y-0 mt-6'
                    : 'opacity-0 translate-y-2 pointer-events-none h-0 overflow-hidden'
            } sticky bottom-4 left-0 right-0 w-full z-40 md:relative md:bottom-auto md:z-auto space-y-4`}
        >
            {isVisible && (
                <>
                    {liveCount === 0 && (
                        <div className="p-4 bg-[#f38ba8]/10 border border-[#f38ba8]/30 rounded-2xl text-[#f38ba8] text-xs sm:text-sm font-bold text-center w-full animate-fade-in select-none">
                            <p>{t('empty_results_wizard')}</p>
                            <button
                                type="button"
                                onClick={resetSpecs}
                                className="mt-2 text-xs text-white underline hover:no-underline font-extrabold cursor-pointer border-0 bg-transparent"
                            >
                                {t('resetFilters')}
                            </button>
                        </div>
                    )}

                    <button
                        onClick={triggerSearch}
                        disabled={loading || liveCount === 0}
                        type="button"
                        className="w-full py-3 rounded-xl font-bold text-base flex items-center justify-center space-x-2 bg-[#cba6f7] text-[#1e1e2e] hover:brightness-110 border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-lg shadow-[#cba6f7]/25"
                    >
                        <Search className="w-5 h-5" />
                        <span>
                            {isCounting
                                ? countingLabel[supportedLanguage]
                                : liveCount !== null
                                  ? resultLabel[supportedLanguage](liveCount)
                                  : t('findLaptop')}
                        </span>
                    </button>
                </>
            )}
        </div>
    );
};

export default SearchCta;
