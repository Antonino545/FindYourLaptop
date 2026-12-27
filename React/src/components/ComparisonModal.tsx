import { useEffect, useRef, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { Laptop } from '../types/Laptop';
import { useLanguage } from '../context/LanguageContext';
import { useLaptopComparison } from '../hooks/useLaptopComparison';
import { formatCPUName, formatGPUName, formatOSName, formatStorageName, getCpuPerformance, getGpuPerformance, parseStorageToGb } from '../utils/formatters';
import { getGap, getVerdicts, type VerdictMetric } from '../utils/comparisonVerdict';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';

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
    /** What makes two laptops tie on this row. Defaults to the printed value */
    getRank?: (item: Laptop) => number | string;
    /** Rows that stay visible when only differences are shown */
    alwaysVisible?: boolean;
}

const COLUMNS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };
const LAPTOP_COLUMNS: Record<number, string> = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' };

interface VerdictCopy {
    best: Record<VerdictMetric, string>;
    worst: Record<VerdictMetric, string>;
    /** Between two laptops: how much better, not just that it is */
    versus: Record<VerdictMetric, (gap: string) => string>;
    shared: string;
    drawbacks: string;
    even: string;
}

const VERDICT_COPY: Record<string, VerdictCopy> = {
    it: {
        best: { price: 'Il meno caro', gpu: 'Grafica più potente', cpu: 'Processore più potente', ram: 'Più RAM', weight: 'Il più leggero', storage: 'Più spazio', score: 'Il più adatto alla tua ricerca' },
        worst: { price: 'Il più caro', gpu: 'Grafica meno potente', cpu: 'Processore meno potente', ram: 'Meno RAM', weight: 'Il più pesante', storage: 'Meno spazio', score: 'Il meno adatto alla tua ricerca' },
        versus: {
            price: gap => `${gap} in meno`,
            gpu: () => 'Grafica più potente',
            cpu: () => 'Processore più potente',
            ram: gap => `${gap} di RAM in più`,
            weight: gap => `${gap} più leggero`,
            storage: gap => `${gap} di spazio in più`,
            score: () => 'Più adatto alla tua ricerca'
        },
        shared: 'In comune',
        drawbacks: 'Punti deboli',
        even: 'Nessun vantaggio netto sugli altri.'
    },
    en: {
        best: { price: 'Cheapest', gpu: 'Most powerful graphics', cpu: 'Most powerful processor', ram: 'Most RAM', weight: 'Lightest', storage: 'Most storage', score: 'Best match for your search' },
        worst: { price: 'Most expensive', gpu: 'Least powerful graphics', cpu: 'Least powerful processor', ram: 'Least RAM', weight: 'Heaviest', storage: 'Least storage', score: 'Weakest match for your search' },
        versus: {
            price: gap => `${gap} cheaper`,
            gpu: () => 'More powerful graphics',
            cpu: () => 'More powerful processor',
            ram: gap => `${gap} more RAM`,
            weight: gap => `${gap} lighter`,
            storage: gap => `${gap} more storage`,
            score: () => 'Better match for your search'
        },
        shared: 'In common',
        drawbacks: 'Weak points',
        even: 'No clear advantage over the others.'
    },
    es: {
        best: { price: 'El más barato', gpu: 'Gráfica más potente', cpu: 'Procesador más potente', ram: 'Más RAM', weight: 'El más ligero', storage: 'Más espacio', score: 'El más adecuado a tu búsqueda' },
        worst: { price: 'El más caro', gpu: 'Gráfica menos potente', cpu: 'Procesador menos potente', ram: 'Menos RAM', weight: 'El más pesado', storage: 'Menos espacio', score: 'El menos adecuado a tu búsqueda' },
        versus: {
            price: gap => `${gap} menos`,
            gpu: () => 'Gráfica más potente',
            cpu: () => 'Procesador más potente',
            ram: gap => `${gap} más de RAM`,
            weight: gap => `${gap} más ligero`,
            storage: gap => `${gap} más de espacio`,
            score: () => 'Más adecuado a tu búsqueda'
        },
        shared: 'En común',
        drawbacks: 'Puntos débiles',
        even: 'Sin ventajas claras sobre los demás.'
    },
    fr: {
        best: { price: 'Le moins cher', gpu: 'Carte graphique la plus puissante', cpu: 'Processeur le plus puissant', ram: 'Le plus de RAM', weight: 'Le plus léger', storage: 'Le plus de stockage', score: 'Le plus adapté à votre recherche' },
        worst: { price: 'Le plus cher', gpu: 'Carte graphique la moins puissante', cpu: 'Processeur le moins puissant', ram: 'Le moins de RAM', weight: 'Le plus lourd', storage: 'Le moins de stockage', score: 'Le moins adapté à votre recherche' },
        versus: {
            price: gap => `${gap} de moins`,
            gpu: () => 'Carte graphique plus puissante',
            cpu: () => 'Processeur plus puissant',
            ram: gap => `${gap} de RAM en plus`,
            weight: gap => `${gap} plus léger`,
            storage: gap => `${gap} de stockage en plus`,
            score: () => 'Plus adapté à votre recherche'
        },
        shared: 'En commun',
        drawbacks: 'Points faibles',
        even: 'Aucun avantage net sur les autres.'
    },
    de: {
        best: { price: 'Am günstigsten', gpu: 'Stärkste Grafik', cpu: 'Stärkster Prozessor', ram: 'Am meisten RAM', weight: 'Am leichtesten', storage: 'Am meisten Speicher', score: 'Passt am besten zur Suche' },
        worst: { price: 'Am teuersten', gpu: 'Schwächste Grafik', cpu: 'Schwächster Prozessor', ram: 'Am wenigsten RAM', weight: 'Am schwersten', storage: 'Am wenigsten Speicher', score: 'Passt am wenigsten zur Suche' },
        versus: {
            price: gap => `${gap} günstiger`,
            gpu: () => 'Stärkere Grafik',
            cpu: () => 'Stärkerer Prozessor',
            ram: gap => `${gap} mehr RAM`,
            weight: gap => `${gap} leichter`,
            storage: gap => `${gap} mehr Speicher`,
            score: () => 'Passt besser zur Suche'
        },
        shared: 'Gemeinsam',
        drawbacks: 'Schwächen',
        even: 'Kein klarer Vorteil gegenüber den anderen.'
    }
};

export default function ComparisonModal({
    comparisonList,
    setShowComparisonModal,
    handleToggleCompare
}: Props) {
    const { t, language } = useLanguage();
    const { bestPriceIdx, bestScoreIdx, bestRamIdx, bestStorageIdx, bestGpuIdx, bestWeightIdx, bestResolutionIdx } = useLaptopComparison(comparisonList);
    const [showOnlyDiffs, setShowOnlyDiffs] = useState(false);
    const [showAllSpecs, setShowAllSpecs] = useState(false);
    const specsRef = useRef<HTMLDivElement>(null);

    const verdictCopy = VERDICT_COPY[language] ?? VERDICT_COPY.en;
    const verdicts = getVerdicts(comparisonList);
    const isComparing = comparisonList.length > 1;
    // With one laptop there is nothing to judge, so its specs are the content
    const areSpecsVisible = showAllSpecs || !isComparing;

    // Bring the newly revealed table into view
    useEffect(() => {
        if (showAllSpecs) specsRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
    }, [showAllSpecs]);

    const cpuScores = comparisonList.map(item => getCpuPerformance(item.CPU).score);

    const specRows: SpecRow[] = [
        {
            label: t('price'),
            getValue: item => item.Price ? `€${item.Price.toLocaleString()}` : t('notAvailable'),
            bestIdx: bestPriceIdx,
            alwaysVisible: true
        },
        {
            label: t('affinityScore'),
            getValue: item => `${Math.round(Number(item.Score))}%`,
            bestIdx: bestScoreIdx,
            alwaysVisible: true
        },
        {
            label: 'CPU',
            getValue: item => formatCPUName(item.CPU),
            bestIdx: cpuScores.indexOf(Math.max(...cpuScores)),
            getRank: item => getCpuPerformance(item.CPU).score
        },
        {
            label: t('gpu'),
            getValue: item => formatGPUName(item.GPU, t('gpuIntegrated')),
            bestIdx: bestGpuIdx,
            getRank: item => getGpuPerformance(item.GPU).score
        },
        {
            label: t('ramLabel'),
            getValue: item => item.RAM ? `${parseFloat(item.RAM)} GB` : t('notAvailable'),
            bestIdx: bestRamIdx
        },
        {
            label: t('storage'),
            getValue: item => formatStorageName(item.Storage),
            bestIdx: bestStorageIdx,
            getRank: item => parseStorageToGb(item.Storage)
        },
        {
            label: t('weight'),
            getValue: item => item.ItemWeightKg ? `${parseFloat(item.ItemWeightKg).toFixed(2)} kg` : t('notAvailable'),
            bestIdx: bestWeightIdx
        },
        {
            label: t('screen'),
            getValue: item => item.ScreenSize ? `${parseFloat(item.ScreenSize)}"` : t('notAvailable')
        },
        {
            label: t('resolution'),
            getValue: item => item.Resolution || t('notAvailable'),
            bestIdx: bestResolutionIdx
        },
        {
            label: t('os'),
            getValue: item => formatOSName(item.OS)
        },
        {
            label: t('touchscreen'),
            getValue: item => item.Touchscreen ? t('yes') : t('no')
        },
        {
            label: t('convertible'),
            getValue: item => item.Convertible ? t('yes') : t('no')
        }
    ];

    const isDifferent = (row: SpecRow) =>
        comparisonList.some(item => row.getValue(item) !== row.getValue(comparisonList[0]));

    const visibleRows = specRows.filter(row => !showOnlyDiffs || row.alwaysVisible || isDifferent(row));

    // Laptops on par with the winner win too; when all are on par nobody does
    const isBest = (row: SpecRow, item: Laptop) => {
        if (row.bestIdx === undefined || row.bestIdx < 0) return false;
        const rank = row.getRank ?? row.getValue;
        const best = rank(comparisonList[row.bestIdx]);
        return rank(item) === best && comparisonList.some(other => rank(other) !== best);
    };

    const renderValue = (row: SpecRow, item: Laptop) => (
        <span
            className={cn(
                'type-data font-semibold break-words',
                isBest(row, item) && '-mx-1 rounded-sm bg-highlight box-decoration-clone px-1 text-highlight-foreground'
            )}
        >
            {row.getValue(item)}
        </span>
    );

    const metricValue: Record<VerdictMetric, (item: Laptop) => string> = {
        price: () => '',
        score: item => `${Math.round(Number(item.Score))}%`,
        cpu: item => formatCPUName(item.CPU),
        gpu: item => formatGPUName(item.GPU, t('gpuIntegrated')),
        ram: item => `${parseFloat(item.RAM)} GB`,
        storage: item => formatStorageName(item.Storage),
        weight: item => `${parseFloat(item.ItemWeightKg).toFixed(2)} kg`
    };

    const formatGap: Record<VerdictMetric, (gap: number) => string> = {
        price: gap => `€${Math.round(gap).toLocaleString()}`,
        ram: gap => `${gap} GB`,
        storage: gap => gap >= 1024 ? `${parseFloat((gap / 1024).toFixed(1))} TB` : `${gap} GB`,
        weight: gap => `${gap.toFixed(2)} kg`,
        cpu: () => '',
        gpu: () => '',
        score: () => ''
    };

    const isDuel = comparisonList.length === 2;

    const claim = (metric: VerdictMetric, idx: number) => isDuel
        ? verdictCopy.versus[metric](formatGap[metric](getGap(metric, comparisonList[idx], comparisonList[1 - idx])))
        : verdictCopy.best[metric];

    const sharedSpecs = (['cpu', 'gpu', 'ram', 'storage'] as const)
        .filter(metric => comparisonList.every(item => metricValue[metric](item) === metricValue[metric](comparisonList[0])))
        .map(metric => metric === 'ram' ? `${metricValue.ram(comparisonList[0])} RAM` : metricValue[metric](comparisonList[0]));

    const renderLaptop = (item: Laptop, idx: number) => {
        const { pros, cons } = verdicts[idx];
        return (
            <li
                key={item.Product_code}
                className="relative flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:px-5 md:py-0 md:first:pl-0 md:last:pr-0"
            >
                <button
                    type="button"
                    onClick={() => handleToggleCompare(item)}
                    className="absolute top-2 right-0 flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:top-0 md:right-3 md:[li:last-child>&]:right-0"
                    title={t('close')}
                >
                    <X className="size-4" />
                </button>
                <div className="flex gap-4 pr-8 md:flex-col md:gap-3 md:pr-0">
                    <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-sm bg-white md:h-28 md:w-36">
                        <img src={item.Images || undefined} alt="" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">
                            <span>#{idx + 1}</span> <span>{item.Brand}</span>
                        </p>
                        <h3 className="line-clamp-2 text-sm leading-snug font-semibold md:min-h-[2lh] md:text-base md:leading-snug" title={item.Title}>
                            {item.Title}
                        </h3>
                        <p className="type-data mt-1 text-xl font-bold">
                            {item.Price ? `€${item.Price.toLocaleString()}` : t('notAvailable')}
                        </p>
                    </div>
                </div>

                {isComparing && (
                    <div className="space-y-3 text-sm">
                        {pros.length > 0 ? (
                            <ul className="space-y-1.5">
                                {pros.map(metric => (
                                    <li key={metric} className="flex flex-wrap items-baseline gap-x-2">
                                        <span className="rounded-sm bg-highlight px-1.5 py-0.5 font-semibold text-highlight-foreground">
                                            {claim(metric, idx)}
                                        </span>
                                        <span className="type-data text-muted-foreground">{metricValue[metric](item)}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-muted-foreground">{verdictCopy.even}</p>
                        )}
                        {cons.length > 0 && (
                            <div>
                                <p className="text-muted-foreground">{verdictCopy.drawbacks}</p>
                                <ul>
                                    {cons.map(metric => (
                                        <li key={metric}>
                                            {[verdictCopy.worst[metric], metricValue[metric](item)].filter(Boolean).join(': ')}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                {item.Affiliate_link && (
                    <Button asChild variant="outline" size="sm" className="mt-auto self-start">
                        <a href={item.Affiliate_link} target="_blank" rel="noopener noreferrer">
                            {t('buy')}
                            <ExternalLink />
                        </a>
                    </Button>
                )}
            </li>
        );
    };

    const columnName = (item: Laptop, idx: number) => `#${idx + 1} ${item.Brand}`;

    return (
        <Dialog
            title={t('comparisonTitle')}
            closeLabel={t('close')}
            onClose={() => setShowComparisonModal(false)}
            className={comparisonList.length > 2 ? 'max-w-4xl' : 'max-w-3xl'}
        >
            <ul className={cn('grid divide-y md:divide-x md:divide-y-0', LAPTOP_COLUMNS[comparisonList.length])}>
                {comparisonList.map(renderLaptop)}
            </ul>

            {isComparing && sharedSpecs.length > 0 && (
                <p className="mt-5 border-t pt-4 text-sm">
                    <span className="text-muted-foreground">{verdictCopy.shared}: </span>
                    {sharedSpecs.join(', ')}
                </p>
            )}

            {isComparing && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
                    <Button variant="link" size="inline" aria-expanded={showAllSpecs} onClick={() => setShowAllSpecs(prev => !prev)}>
                        {t(showAllSpecs ? 'showLessSpecs' : 'showAllSpecs')}
                    </Button>
                    {showAllSpecs && (
                        <ToggleOption label={t('showOnlyDiffs')} checked={showOnlyDiffs} onChange={setShowOnlyDiffs} />
                    )}
                </div>
            )}

            {areSpecsVisible && (
                <div ref={specsRef} className="mt-4 text-sm">
                    {/* Desktop: one table, laptops as columns */}
                    <table className="hidden w-full table-fixed border-collapse text-left md:table">
                        <thead>
                            <tr>
                                <th scope="col" className="w-32 pb-2">
                                    <span className="sr-only">{t('comparisonSpecs')}</span>
                                </th>
                                {comparisonList.map((item, idx) => (
                                    <th key={item.Product_code} scope="col" className="pb-2 pl-5 font-semibold">{columnName(item, idx)}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {visibleRows.map(row => (
                                <tr key={row.label} className="border-t align-top">
                                    <th scope="row" className="py-2 pr-4 font-normal text-muted-foreground">{row.label}</th>
                                    {comparisonList.map(item => (
                                        <td key={item.Product_code} className="py-2 pl-5">{renderValue(row, item)}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Mobile: spec name on its own line, values side by side below it */}
                    <div className="md:hidden">
                        <div className={cn('grid gap-4 pb-2 font-semibold', COLUMNS[comparisonList.length])}>
                            {comparisonList.map((item, idx) => <p key={item.Product_code}>{columnName(item, idx)}</p>)}
                        </div>
                        <dl>
                            {visibleRows.map(row => (
                                <div key={row.label} className="border-t py-2">
                                    <dt className="text-muted-foreground">{row.label}</dt>
                                    <dd className={cn('mt-0.5 grid gap-4', COLUMNS[comparisonList.length])}>
                                        {comparisonList.map(item => (
                                            <div key={item.Product_code} className="min-w-0">{renderValue(row, item)}</div>
                                        ))}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </div>
            )}
        </Dialog>
    );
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
