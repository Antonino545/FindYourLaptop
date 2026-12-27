import React from 'react';
import { useLanguage } from "@/context/LanguageContext.tsx";

const LOADING_LABEL = {
    it: 'Cerco i portatili più adatti…',
    en: 'Finding the best matches…',
    es: 'Buscando los portátiles más adecuados…',
    fr: 'Recherche des ordinateurs les plus adaptés…',
    de: 'Passende Laptops werden gesucht…'
};

/** Same outline as LaptopCard, so results replace it without a jump. */
const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div className={`space-y-4 rounded-lg border bg-card p-4 sm:p-5 ${className}`}>
        <div className="h-5 w-32 rounded-sm bg-muted" />
        <div className="h-40 rounded-md bg-muted" />
        <div className="space-y-2">
            <div className="h-4 rounded-sm bg-muted" />
            <div className="h-4 w-2/3 rounded-sm bg-muted" />
        </div>
        <div className="h-8 w-24 rounded-sm bg-muted" />
        <div className="space-y-3 border-t pt-4">
            {[0, 1, 2, 3].map(row => <div key={row} className="h-4 rounded-sm bg-muted" />)}
        </div>
    </div>
);

const LoadingSpinner: React.FC = () => {
    const { language } = useLanguage();

    return (
        <div className="pt-4">
            <p role="status" className="type-wide mb-6 text-2xl font-bold">{LOADING_LABEL[language]}</p>
            <div aria-hidden="true" className="grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                <SkeletonCard />
                <SkeletonCard className="hidden sm:block" />
                <SkeletonCard className="hidden lg:block" />
            </div>
        </div>
    );
};

export default LoadingSpinner;
