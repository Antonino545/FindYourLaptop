import React, { useState, useMemo } from 'react';
import type { Laptop } from "../types/Laptop";
import { Button } from "@/components/ui/button";
import { formatCPUName, formatGPUName, formatStorageName } from '../utils/formatters';
import { useLanguage } from "@/context/LanguageContext.tsx";
import { LaptopDetailsModal } from './LaptopDetailsModal';
import { MatchExplanation } from './LaptopCard/MatchExplanation';
import { LaptopImage } from './LaptopCard/LaptopImage';
import { SpecsGrid, type SpecItem } from './LaptopCard/SpecsGrid';

interface Props {
    laptop: Laptop;
    comparisonList: Laptop[];
    onToggleCompare: (laptop: Laptop) => void;
    activeTags?: Array<{ id: string; label: string; emoji: string }>;
}

const PRICE_NOTE = {
    it: "Prezzo d'archivio dal catalogo Amazon storico (aggiornato al 2023)",
    en: "Archival price from the historical Amazon catalog (updated to 2023)",
    es: "Precio de archivo del catálogo histórico de Amazon (actualizado a 2023)",
    fr: "Prix d'archive du catalogue historique Amazon (mis à jour en 2023)",
    de: "Archivpreis aus dem historischen Amazon-Katalog (Stand 2023)"
};

const DETAILS_LABEL = { it: 'Dettagli', en: 'Details', es: 'Detalles', fr: 'Détails', de: 'Details' };

const LaptopCard: React.FC<Props> = ({ laptop, comparisonList, onToggleCompare, activeTags = [] }) => {
    const { t, language } = useLanguage();
    const [showDetails, setShowDetails] = useState(false);

    const elevatedSpecKeys = useMemo(() => {
        const keys = new Set<string>();
        const gamingActive = activeTags.some(t => t.id === 'gaming');
        const devActive = activeTags.some(t => t.id === 'dev-cad' || t.id === 'design-editing');
        const travelActive = activeTags.some(t => t.id === 'travel-battery');

        if (gamingActive) {
            keys.add('CPU');
            keys.add('GPU');
        }
        if (devActive) {
            keys.add('CPU');
            keys.add('RAM');
        }
        if (travelActive) {
            keys.add('ItemWeightKg');
            keys.add('Weight');
        }
        return keys;
    }, [activeTags]);

    const seeWhyItMatchesLabel = useMemo(() => {
        if (language === 'it') return 'Scopri perché fa per te';
        if (language === 'es') return 'Ver por qué coincide';
        if (language === 'fr') return 'Pourquoi il correspond';
        if (language === 'de') return 'Warum es passt';
        return 'See why it matches';
    }, [language]);

    const mostRelevantLabel = useMemo(() => {
        if (language === 'it') return 'Più Rilevante';
        if (language === 'es') return 'Más Relevante';
        if (language === 'fr') return 'Plus Pertinent';
        if (language === 'de') return 'Sehr Relevant';
        return 'Most Relevant';
    }, [language]);

    const gamingWarningLabel = useMemo(() => {
        if (language === 'it') return 'Integrata - Limite Gaming';
        if (language === 'es') return 'Integrada - Límite de Juego';
        if (language === 'fr') return 'Intégrée - Limite Jeu';
        if (language === 'de') return 'Integriert - Gaming-Limit';
        return 'Integrated - Gaming Limit';
    }, [language]);

    const score = (laptop && laptop.Score) ? laptop.Score : 0;

    const isSameLaptop = (a: Laptop, b: Laptop) => {
        return a.Product_code === b.Product_code && 
               a.Title === b.Title && 
               a.RAM === b.RAM && 
               a.Storage === b.Storage && 
               a.CPU === b.CPU && 
               a.GPU === b.GPU &&
               a.Price === b.Price;
    };
    const isCompared = comparisonList.some(item => isSameLaptop(item, laptop));

    // The specs people compare at a glance; everything else is in the details dialog
    const specs: SpecItem[] = [
        {
            key: 'CPU',
            label: "CPU",
            value: formatCPUName(laptop.CPU)
        },
        {
            key: 'RAM',
            label: t('ramLabel'),
            value: laptop.RAM ? `${parseFloat(String(laptop.RAM))} GB` : t('notAvailable')
        },
        {
            key: 'GPU',
            label: t('gpu'),
            value: formatGPUName(laptop.GPU, t('gpuIntegrated'))
        },
        {
            key: 'Storage',
            label: t('storage'),
            value: formatStorageName(laptop.Storage)
        },
        {
            key: 'ScreenSize',
            label: t('screen'),
            value: (laptop.ScreenSize != null && parseFloat(String(laptop.ScreenSize)) > 0)
                ? `${parseFloat(Number(laptop.ScreenSize).toFixed(1))}"`
                : t('notAvailable')
        },
        {
            key: 'ItemWeightKg',
            label: t('weight'),
            value: laptop.ItemWeightKg ? `${parseFloat(Number(laptop.ItemWeightKg).toFixed(2))} kg` : t('notAvailable')
        },
    ];

    return (
        <article className="flex h-full flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5">
            <div className="flex min-h-6 items-center justify-between gap-3 text-sm">
                {score >= 60 ? (
                    <p>
                        <span className="type-data text-base font-bold">{Math.round(score)}%</span>{' '}
                        <span className="text-muted-foreground">{t('affinityScore').toLowerCase()}</span>
                    </p>
                ) : (
                    <Button variant="link" size="inline" onClick={() => setShowDetails(true)}>
                        {seeWhyItMatchesLabel}
                    </Button>
                )}
                <label className="flex cursor-pointer items-center gap-2 py-1 font-semibold">
                    <input
                        type="checkbox"
                        checked={isCompared}
                        onChange={() => onToggleCompare(laptop)}
                        className="size-4 cursor-pointer accent-foreground"
                    />
                    {t('compareLabel')}
                </label>
            </div>

            <LaptopImage laptop={laptop} />

            <h3 className="line-clamp-2 min-h-[2lh] leading-snug font-semibold" title={laptop.Title}>
                {laptop.Title}
            </h3>

            <div className="flex items-center justify-between gap-4">
                <p className="type-data" title={PRICE_NOTE[language]}>
                    <span className="text-2xl font-bold">
                        {laptop.Price ? `€${laptop.Price.toLocaleString()}` : t('notAvailable')}
                    </span>
                    {!!laptop.Price && <span className="ml-1.5 text-sm text-muted-foreground">(2023)</span>}
                </p>
                <Button variant="outline" size="sm" onClick={() => setShowDetails(true)}>
                    {DETAILS_LABEL[language]}
                </Button>
            </div>

            <MatchExplanation laptop={laptop} language={language} />

            <SpecsGrid
                specs={specs}
                laptop={laptop}
                elevatedSpecKeys={elevatedSpecKeys}
                activeTags={activeTags}
                t={t}
                mostRelevantLabel={mostRelevantLabel}
                gamingWarningLabel={gamingWarningLabel}
            />

            <LaptopDetailsModal isOpen={showDetails} onClose={() => setShowDetails(false)} laptop={laptop} />
        </article>
    );
};

export default LaptopCard;
