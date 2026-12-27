import { Fragment, useEffect, useRef, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { Laptop } from '../types/Laptop';
import { useLanguage } from '../context/LanguageContext';
import { useLaptopComparison } from '../hooks/useLaptopComparison';
import { formatCPUName, formatGPUName, formatOSName, formatStorageName, getCpuPerformance, getGpuPerformance, parseStorageToGb } from '../utils/formatters';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { Meter } from './ui/meter';

interface Props {
    comparisonList: Laptop[];
    setShowComparisonModal: (show: boolean) => void;
    handleToggleCompare: (laptop: Laptop) => void;
}

interface SpecRow {
    label: string;
    getValue: (item: Laptop) => string;
    /** Index of the laptop that wins this row, -1 when there is none */
    bestIdx?: number;
    /** 0-100, drawn as a bar under the value */
    getMeter?: (item: Laptop) => number;
    getNote?: (item: Laptop) => string;
    /** What makes two laptops tie on this row. Defaults to the meter, then to the printed value */
    getRank?: (item: Laptop) => number | string;
    /** Rows that stay visible when only differences are shown */
    alwaysVisible?: boolean;
    /** Rows hidden until all specs are requested */
    isSecondary?: boolean;
}

const HIGHLIGHT_LABEL = {
    it: 'Evidenzia migliori',
    en: 'Highlight best',
    es: 'Destacar mejores',
    fr: 'Surligner les meilleurs',
    de: 'Beste hervorheben'
};

const COLUMNS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };

export default function ComparisonModal({
    comparisonList,
    setShowComparisonModal,
    handleToggleCompare
}: Props) {
    const { t, language } = useLanguage();
    const { bestPriceIdx, bestScoreIdx, bestRamIdx, bestStorageIdx, bestGpuIdx, bestWeightIdx, bestResolutionIdx } = useLaptopComparison(comparisonList);
    const [showOnlyDiffs, setShowOnlyDiffs] = useState(false);
    const [showAllSpecs, setShowAllSpecs] = useState(false);
    const [highlightBestSpecs, setHighlightBestSpecs] = useState(true);
    const bodyRef = useRef<HTMLDivElement>(null);

    // Bring the newly revealed rows into view
    useEffect(() => {
        if (!showAllSpecs) return;
        bodyRef.current?.scrollTo?.({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
    }, [showAllSpecs]);

    const specRows: SpecRow[] = [
        {
            label: t('price'),
            getValue: item => item.Price ? `€${item.Price.toLocaleString()}` : t('notAvailable'),
            bestIdx: bestPriceIdx,
            getMeter: affordability,
            getRank: item => item.Price,
            getNote: item => `${t('affordabilityLabel')} ${Math.round(affordability(item))}%`,
            alwaysVisible: true
        },
        {
            label: t('affinityScore'),
            getValue: item => `${parseFloat(Number(item.Score).toFixed(2))}%`,
            bestIdx: bestScoreIdx,
            getMeter: item => Number(item.Score),
            alwaysVisible: true
        },
        {
            label: 'CPU',
            getValue: item => formatCPUName(item.CPU),
            getMeter: item => getCpuPerformance(item.CPU).score,
            getNote: item => {
                const { labelKey, score } = getCpuPerformance(item.CPU);
                return `${t(labelKey)}, ${Math.round(score)}%`;
            }
        },
        {
            label: t('ramLabel'),
            getValue: item => item.RAM ? `${parseFloat(item.RAM)} GB` : t('notAvailable'),
            bestIdx: bestRamIdx,
            getMeter: item => ((parseFloat(item.RAM) || 0) / 32) * 100
        },
        {
            label: t('gpu'),
            getValue: item => formatGPUName(item.GPU, t('gpuIntegrated')),
            bestIdx: bestGpuIdx,
            getMeter: item => getGpuPerformance(item.GPU).score,
            getNote: item => {
                const { labelKey, score } = getGpuPerformance(item.GPU);
                return `${t(labelKey)}, ${Math.round(score)}%`;
            }
        },
        {
            label: t('storage'),
            getValue: item => formatStorageName(item.Storage),
            bestIdx: bestStorageIdx,
            getMeter: item => (parseStorageToGb(item.Storage) / 1024) * 100
        },
        {
            label: t('screen'),
            getValue: item => item.ScreenSize ? `${parseFloat(item.ScreenSize)}"` : t('notAvailable'),
            isSecondary: true
        },
        {
            label: t('resolution'),
            getValue: item => item.Resolution || t('notAvailable'),
            bestIdx: bestResolutionIdx,
            isSecondary: true
        },
        {
            label: t('os'),
            getValue: item => formatOSName(item.OS),
            isSecondary: true
        },
        {
            label: t('weight'),
            getValue: item => item.ItemWeightKg ? `${parseFloat(item.ItemWeightKg).toFixed(2)} kg` : t('notAvailable'),
            bestIdx: bestWeightIdx,
            isSecondary: true
        },
        {
            label: t('touchscreen'),
            getValue: item => item.Touchscreen ? t('yes') : t('no'),
            isSecondary: true
        },
        {
            label: t('convertible'),
            getValue: item => item.Convertible ? t('yes') : t('no'),
            isSecondary: true
        }
    ];

    const isDifferent = (row: SpecRow) =>
        comparisonList.some(item => row.getValue(item) !== row.getValue(comparisonList[0]));

    const visibleRows = specRows.filter(row => {
        if (showOnlyDiffs && !row.alwaysVisible && !isDifferent(row)) return false;
        return showAllSpecs || !row.isSecondary;
    });

    // Laptops on par with the winner win too; when all are on par nobody does
    const isBest = (row: SpecRow, item: Laptop) => {
        if (!highlightBestSpecs || row.bestIdx === undefined || row.bestIdx < 0) return false;
        const rank = row.getRank ?? row.getMeter ?? row.getValue;
        const best = rank(comparisonList[row.bestIdx]);
        return rank(item) === best && comparisonList.some(other => rank(other) !== best);
    };

    const renderValue = (row: SpecRow, item: Laptop) => (
        <div className="type-data min-w-0 space-y-1.5">
            <p className="font-semibold break-words">
                <span className={cn(isBest(row, item) && '-mx-1 rounded-sm bg-highlight box-decoration-clone px-1 text-highlight-foreground')}>
                    {row.getValue(item)}
                </span>
            </p>
            {row.getMeter && <Meter value={row.getMeter(item)} />}
            {row.getNote && <p className="text-xs text-muted-foreground">{row.getNote(item)}</p>}
        </div>
    );

    const renderLaptopHeader = (item: Laptop, idx: number) => (
        <div className="relative flex h-full flex-col gap-2">
            <div className="flex h-20 items-center justify-center rounded-md bg-white p-2 md:h-28">
                <img src={item.Images || undefined} alt="" className="max-h-full max-w-full object-contain" />
            </div>
            <button
                type="button"
                onClick={() => handleToggleCompare(item)}
                className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-md bg-white text-neutral-600 transition-colors hover:bg-neutral-200 hover:text-black"
                title={t('close')}
            >
                <X className="size-4" />
            </button>
            <p className="text-sm text-muted-foreground">
                <span>#{idx + 1}</span> <span>{item.Brand}</span>
            </p>
            <h3 className="line-clamp-2 text-sm leading-snug font-semibold" title={item.Title}>{item.Title}</h3>
            {item.Affiliate_link && (
                <Button asChild variant="outline" size="sm" className="mt-auto w-full">
                    <a href={item.Affiliate_link} target="_blank" rel="noopener noreferrer">
                        {t('buy')}
                        <ExternalLink />
                    </a>
                </Button>
            )}
        </div>
    );

    return (
        <Dialog
            title={t('comparisonTitle')}
            closeLabel={t('close')}
            onClose={() => setShowComparisonModal(false)}
            className="max-w-5xl"
            bodyRef={bodyRef}
        >
            {comparisonList.length > 1 && (
                <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                    <p className="mr-auto text-muted-foreground">
                        {t('comparingCount').replace('{count}', String(comparisonList.length))}
                    </p>
                    <ToggleOption label={t('showOnlyDiffs')} checked={showOnlyDiffs} onChange={setShowOnlyDiffs} />
                    <ToggleOption label={HIGHLIGHT_LABEL[language]} checked={highlightBestSpecs} onChange={setHighlightBestSpecs} />
                </div>
            )}

            {/* Desktop: one table, laptops as columns */}
            <table className="hidden w-full table-fixed border-collapse text-left text-sm md:table">
                <thead>
                    <tr className="align-top">
                        <th scope="col" className="w-40 pb-5">
                            <span className="sr-only">{t('comparisonSpecs')}</span>
                        </th>
                        {comparisonList.map((item, idx) => (
                            <th key={item.Product_code} scope="col" className="h-px pb-5 pl-6 font-normal">
                                {renderLaptopHeader(item, idx)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {visibleRows.map(row => (
                        <tr key={row.label} className="border-t align-top">
                            <th scope="row" className="py-3 pr-4 font-normal text-muted-foreground">{row.label}</th>
                            {comparisonList.map(item => (
                                <td key={item.Product_code} className="py-3 pl-6">{renderValue(row, item)}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Mobile: spec name on its own line, values side by side below it */}
            <div className="text-sm md:hidden">
                <div className={cn('grid gap-4 pb-4', COLUMNS[comparisonList.length])}>
                    {comparisonList.map((item, idx) => (
                        <Fragment key={item.Product_code}>{renderLaptopHeader(item, idx)}</Fragment>
                    ))}
                </div>
                <dl>
                    {visibleRows.map(row => (
                        <div key={row.label} className="border-t py-3">
                            <dt className="text-muted-foreground">{row.label}</dt>
                            <dd className={cn('mt-1 grid gap-4', COLUMNS[comparisonList.length])}>
                                {comparisonList.map(item => (
                                    <Fragment key={item.Product_code}>{renderValue(row, item)}</Fragment>
                                ))}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>

            <div className="border-t pt-4">
                <Button variant="link" size="inline" aria-expanded={showAllSpecs} onClick={() => setShowAllSpecs(prev => !prev)}>
                    {t(showAllSpecs ? 'showLessSpecs' : 'showAllSpecs')}
                </Button>
            </div>
        </Dialog>
    );
}

function affordability(item: Laptop) {
    return item.Price ? Math.max(8, Math.min(100, 100 - (item.Price / 2500) * 100)) : 0;
}

function ToggleOption({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
    return (
        <label className="flex cursor-pointer items-center gap-2 py-1 font-semibold">
            <input
                type="checkbox"
                checked={checked}
                onChange={event => onChange(event.target.checked)}
                className="size-4 accent-foreground"
            />
            {label}
        </label>
    );
}
