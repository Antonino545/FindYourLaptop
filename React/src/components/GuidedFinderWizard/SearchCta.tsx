import { Button } from '../ui/button';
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
    hasSearched?: boolean;
}

const countingLabel = {
    it: 'Calcolo...',
    en: 'Calculating...',
    es: 'Calculando...',
    fr: 'Calcul...',
    de: 'Berechnen...'
};

const initialSearchLabel = {
    it: 'Cerca portatili',
    en: 'Search laptops',
    es: 'Buscar portátiles',
    fr: 'Rechercher des ordinateurs',
    de: 'Laptops suchen'
};

const refineLabel = {
    it: 'Perfeziona i risultati',
    en: 'Refine results',
    es: 'Refinar resultados',
    fr: 'Affiner les résultats',
    de: 'Ergebnisse verfeinern'
};

const SearchCta = ({
    t,
    language,
    isVisible,
    liveCount,
    isCounting,
    loading,
    resetSpecs,
    triggerSearch,
    hasSearched = false
}: SearchCtaProps) => {
    if (!isVisible) return null;

    const supportedLanguage = toSupportedLanguage(language);
    const label = hasSearched ? refineLabel : initialSearchLabel;

    return (
        // Stays reachable while scrolling long filter lists on small screens
        <div className="sticky bottom-0 z-30 -mx-4 space-y-3 border-t bg-background px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:p-0">
            {liveCount === 0 && (
                <div role="status" className="text-sm">
                    <p>{t('empty_results_wizard')}</p>
                    <Button variant="link" size="inline" className="mt-1" onClick={resetSpecs}>
                        {t('resetFilters')}
                    </Button>
                </div>
            )}

            <Button
                size="lg"
                onClick={triggerSearch}
                disabled={loading || liveCount === 0}
                className="w-full sm:w-auto sm:min-w-56"
            >
                {(isCounting ? countingLabel : label)[supportedLanguage]}
            </Button>
        </div>
    );
};

export default SearchCta;
