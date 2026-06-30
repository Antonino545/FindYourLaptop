import { useState, useRef, useEffect } from 'react';
import type { Laptop } from '../types/Laptop';
import { useLanguage } from '../context/LanguageContext';
import { useLaptopComparison } from '../hooks/useLaptopComparison';
import { formatCPUName, formatGPUName, formatOSName, formatStorageName, getCpuPerformance, getGpuPerformance, parseStorageToGb } from '../utils/formatters';

interface Props {
    comparisonList: Laptop[];
    setShowComparisonModal: (show: boolean) => void;
    handleToggleCompare: (laptop: Laptop) => void;
}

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
    const modalBodyRef = useRef<HTMLDivElement>(null);
    const expandButtonRef = useRef<HTMLButtonElement>(null);
    const scrollAnimRef = useRef<number | null>(null);
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        if (modalBodyRef.current) {
            const container = modalBodyRef.current;
            
            const performScroll = () => {
                // Cancel any running animation
                if (scrollAnimRef.current !== null) {
                    cancelAnimationFrame(scrollAnimRef.current);
                }

                const targetScrollTop = container.scrollHeight - container.clientHeight;
                if (targetScrollTop > container.scrollTop) {
                    const start = container.scrollTop;
                    const change = targetScrollTop - start;
                    const duration = 450; // ms
                    const startTime = performance.now();

                    const animate = (currentTime: number) => {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1);
                        // Ease in-out quadratic formula
                        const ease = progress < 0.5 
                            ? 2 * progress * progress 
                            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
                        
                        container.scrollTop = start + change * ease;

                        if (progress < 1) {
                            scrollAnimRef.current = requestAnimationFrame(animate);
                        } else {
                            scrollAnimRef.current = null;
                        }
                    };

                    scrollAnimRef.current = requestAnimationFrame(animate);
                }
            };

            // Staggered timeouts to ensure rendering/layout calculation is complete
            const timer1 = setTimeout(performScroll, 50);
            const timer2 = setTimeout(performScroll, 150);
            const timer3 = setTimeout(performScroll, 300);

            return () => {
                clearTimeout(timer1);
                clearTimeout(timer2);
                clearTimeout(timer3);
                if (scrollAnimRef.current !== null) {
                    cancelAnimationFrame(scrollAnimRef.current);
                }
            };
        }
    }, [showAllSpecs, showOnlyDiffs, highlightBestSpecs]);

    const laptopBadges = [
                        { text: 'text-[#cba6f7]', bg: 'bg-[#cba6f7]/10', border: 'border-[#cba6f7]/30' },
                        { text: 'text-[#89b4fa]', bg: 'bg-[#89b4fa]/10', border: 'border-[#89b4fa]/30' },
                        { text: 'text-[#a6e3a1]', bg: 'bg-[#a6e3a1]/10', border: 'border-[#a6e3a1]/30' }
                    ];

                    const specRows: {
                        label: string;
                        getValue: (item: Laptop) => string;
                        isBest?: (idx: number) => boolean;
                        highlight?: boolean;
                        isSecondary?: boolean;
                        renderCustom?: (item: Laptop, _idx: number, isBest: boolean, isDifferent: boolean) => React.ReactNode;
                    }[] = [
                        { 
                            label: t('budget'), 
                            getValue: (item: Laptop) => item.Price ? `€${item.Price.toLocaleString()}` : t('notAvailable'), 
                            isBest: (idx: number) => idx === bestPriceIdx,
                            highlight: true,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean) => {
                                const priceVal = item.Price || 0;
                                const affordability = priceVal ? Math.max(8, Math.min(100, 100 - (priceVal / 2500) * 100)) : 0;
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#94e2d5]' : 'from-[#89b4fa] to-[#b4befe]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#f9e2af]'}>
                                                {item.Price ? `€${item.Price.toLocaleString()}` : t('notAvailable')}
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                {t('affordabilityLabel') || 'Affordability'}: {Math.round(affordability)}%
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${affordability}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('affinityScore'), 
                            getValue: (item: Laptop) => `${parseFloat(Number(item.Score).toFixed(2))}%`, 
                            isBest: (idx: number) => idx === bestScoreIdx,
                            highlight: true,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean) => {
                                const scoreVal = parseFloat(Number(item.Score).toFixed(2));
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#cba6f7]' : 'from-[#89b4fa] to-[#cba6f7]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#cdd6f4]'}>
                                                {scoreVal}%
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                {t('affinityScore')}
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${scoreVal}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: "CPU", 
                            getValue: (item: Laptop) => formatCPUName(item.CPU),
                            renderCustom: (item: Laptop, _idx: number, _isBest: boolean) => {
                                const perf = getCpuPerformance(item.CPU);
                                const formattedName = formatCPUName(item.CPU);
                                return (
                                    <div className="flex flex-col w-full text-left gap-1">
                                        <div className="text-xs sm:text-sm font-bold text-[#cdd6f4] leading-tight">
                                            {formattedName}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${perf.bgClass} ${perf.borderClass} text-transparent bg-clip-text bg-gradient-to-r ${perf.color}`}>
                                                {t(perf.labelKey)}
                                            </span>
                                            <span className="text-[9px] text-[#a6adc8] font-medium leading-none">
                                                {Math.round(perf.score)}% Power
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${perf.color} transition-all duration-500`}
                                                style={{ width: `${perf.score}%` }}
                                            />
                                        </div>
                                        <div className="hidden md:block text-[10px] text-[#a6adc8]/90 font-medium italic leading-tight mt-0.5 max-w-[240px] whitespace-normal">
                                            {t(perf.descKey)}
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('ramLabel'), 
                            getValue: (item: Laptop) => item.RAM ? `${parseFloat(item.RAM)} GB` : t('notAvailable'),
                            isBest: (idx: number) => idx === bestRamIdx,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean, isDifferent: boolean) => {
                                const ramGb = parseFloat(item.RAM) || 0;
                                if (!isDifferent) {
                                    return (
                                        <div className="text-xs sm:text-sm font-bold text-[#cdd6f4] text-center w-full">
                                            {ramGb ? `${ramGb} GB` : t('notAvailable')}
                                        </div>
                                    );
                                }
                                const pct = Math.min(100, (ramGb / 32) * 100);
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#89b4fa]' : 'from-[#89b4fa] to-[#74c7ec]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#cdd6f4]'}>
                                                {ramGb ? `${ramGb} GB` : t('notAvailable')}
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                RAM
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('gpu'), 
                            getValue: (item: Laptop) => formatGPUName(item.GPU, t('gpuIntegrated')),
                            isBest: (idx: number) => idx === bestGpuIdx,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean) => {
                                const perf = getGpuPerformance(item.GPU);
                                const formattedName = formatGPUName(item.GPU, t('gpuIntegrated'));
                                return (
                                    <div className="flex flex-col w-full text-left gap-1">
                                        <div className={`text-xs sm:text-sm font-bold leading-tight ${isBest ? 'text-[#a6e3a1]' : 'text-[#cdd6f4]'}`}>
                                            {formattedName}
                                            {isBest && <span className="ml-1 text-xs" title="Best GPU">🏆</span>}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${perf.bgClass} ${perf.borderClass} text-transparent bg-clip-text bg-gradient-to-r ${perf.color}`}>
                                                {t(perf.labelKey)}
                                            </span>
                                            <span className="text-[9px] text-[#a6adc8] font-medium leading-none">
                                                {Math.round(perf.score)}% Power
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${perf.color} transition-all duration-500`}
                                                style={{ width: `${perf.score}%` }}
                                            />
                                        </div>
                                        <div className="hidden md:block text-[10px] text-[#a6adc8]/90 font-medium italic leading-tight mt-0.5 max-w-[240px] whitespace-normal">
                                            {t(perf.descKey)}
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('storage'), 
                            getValue: (item: Laptop) => formatStorageName(item.Storage),
                            isBest: (idx: number) => idx === bestStorageIdx,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean, isDifferent: boolean) => {
                                const formatted = formatStorageName(item.Storage);
                                if (!isDifferent) {
                                    return (
                                        <div className="text-xs sm:text-sm font-bold text-[#cdd6f4] text-center w-full">
                                            {formatted}
                                        </div>
                                    );
                                }
                                const storageGb = parseStorageToGb(item.Storage);
                                const pct = Math.min(100, (storageGb / 1024) * 100);
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#b4befe]' : 'from-[#89b4fa] to-[#b4befe]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#cdd6f4]'}>
                                                {formatted}
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                {t('storage')}
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('screen'), 
                            getValue: (item: Laptop) => item.ScreenSize ? `${parseFloat(item.ScreenSize)}"` : t('notAvailable'),
                            isSecondary: true
                        },
                        { 
                            label: t('resolution'), 
                            getValue: (item: Laptop) => item.Resolution || t('notAvailable'),
                            isBest: (idx: number) => idx === bestResolutionIdx,
                            highlight: true,
                            isSecondary: true
                        },
                        { 
                            label: t('os'), 
                            getValue: (item: Laptop) => formatOSName(item.OS),
                            isSecondary: true
                        },
                        { 
                            label: t('weight'), 
                            getValue: (item: Laptop) => item.ItemWeightKg ? `${parseFloat(item.ItemWeightKg).toFixed(2)} kg` : t('notAvailable'),
                            isBest: (idx: number) => idx === bestWeightIdx,
                            highlight: true,
                            isSecondary: true
                        },
                        { 
                            label: t('touchscreen'), 
                            getValue: (item: Laptop) => item.Touchscreen ? t('yes') : t('no'),
                            isSecondary: true
                        },
                        { 
                            label: t('convertible'), 
                            getValue: (item: Laptop) => item.Convertible ? t('yes') : t('no'),
                            isSecondary: true
                        },
                    ];

                    return (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11111b]/80 backdrop-blur-md transition-all duration-300 animate-in fade-in">
                            <div className="bg-[#1e1e2e]/95 border border-[#313244] rounded-2xl shadow-2xl w-full max-w-5xl mx-auto relative max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                                
                                {/* Modal Header */}
                                <div className="flex items-center justify-between px-6 py-4 border-b border-[#313244] shrink-0">
                                    <h2 className="text-xl md:text-2xl font-extrabold text-[#cba6f7]">
                                        {t('comparisonTitle')}
                                    </h2>
                                    <button
                                        onClick={() => setShowComparisonModal(false)}
                                        className="text-[#a6adc8] hover:text-[#cba6f7] text-2xl font-bold transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#313244]/50"
                                        aria-label={t('termsClose')}
                                    >
                                        ×
                                    </button>
                                </div>

                                {/* Modal Body (Scrollable) */}
                                <div ref={modalBodyRef} className="flex-1 overflow-y-auto p-6 md:p-8 scrollbar-thin scrollbar-thumb-[#313244] scrollbar-track-transparent">
                                    {/* Controls bar (Only if comparing multiple laptops) */}
                                    {comparisonList.length > 1 && (
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 bg-[#313244]/15 border border-[#313244]/30 rounded-xl p-3">
                                            <div className="text-xs sm:text-sm text-[#a6adc8]">
                                                {t('comparingCount')?.replace('{count}', String(comparisonList.length)) || `Confronto tra ${comparisonList.length} laptop`}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowOnlyDiffs(prev => !prev)}
                                                    className="flex items-center space-x-2 cursor-pointer select-none focus:outline-none bg-transparent border-none"
                                                >
                                                    <span className="text-xs sm:text-sm font-bold text-[#cdd6f4]">
                                                        {t('showOnlyDiffs') || 'Mostra solo differenze'}
                                                    </span>
                                                    <div className="relative">
                                                        <div className={`w-9 h-5 rounded-full transition-colors duration-200 ${showOnlyDiffs ? 'bg-[#cba6f7]' : 'bg-[#45475a]'}`} />
                                                        <div className={`absolute left-0.5 top-0.5 bg-[#1e1e2e] w-4 h-4 rounded-full transition-transform duration-200 ${showOnlyDiffs ? 'transform translate-x-4' : ''}`} />
                                                    </div>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setHighlightBestSpecs(prev => !prev)}
                                                    className="flex items-center space-x-2 cursor-pointer select-none focus:outline-none bg-transparent border-none"
                                                >
                                                    <span className="text-xs sm:text-sm font-bold text-[#cdd6f4]">
                                                        {language === 'it' ? 'Evidenzia migliori' : language === 'es' ? 'Destacar mejores' : language === 'fr' ? 'Surligner les meilleurs' : language === 'de' ? 'Beste hervorheben' : 'Highlight Best'}
                                                    </span>
                                                    <div className="relative">
                                                        <div className={`w-9 h-5 rounded-full transition-colors duration-200 ${highlightBestSpecs ? 'bg-[#cba6f7]' : 'bg-[#45475a]'}`} />
                                                        <div className={`absolute left-0.5 top-0.5 bg-[#1e1e2e] w-4 h-4 rounded-full transition-transform duration-200 ${highlightBestSpecs ? 'transform translate-x-4' : ''}`} />
                                                    </div>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Desktop View Table */}
                                    <div className="hidden md:block overflow-x-auto scrollbar-thin scrollbar-thumb-[#313244] scrollbar-track-transparent pb-4">
                                        <table className="w-full text-left border-collapse min-w-[600px]">
                                            <thead>
                                                <tr className="border-b border-[#313244]">
                                                    <th className="p-3 text-xs font-bold text-[#cba6f7] uppercase tracking-wider w-[120px] sm:w-[160px]">{t('comparisonSpecs')}</th>
                                                    {comparisonList.map((item, idx) => (
                                                        <th key={idx} className="p-3 w-1/3 min-w-[200px] text-center relative border-l border-[#313244]">
                                                            <button
                                                                onClick={() => handleToggleCompare(item)}
                                                                className="absolute top-2 right-2 text-[#a6adc8] hover:text-[#f38ba8] transition-colors"
                                                                title={t('close')}
                                                            >
                                                                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </button>
                                                            <div className="flex flex-col items-center gap-2 pt-4">
                                                                <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[10px] font-bold border mb-1 ${laptopBadges[idx % laptopBadges.length].text} ${laptopBadges[idx % laptopBadges.length].bg} ${laptopBadges[idx % laptopBadges.length].border}`}>
                                                                    #{idx + 1}
                                                                </span>
                                                                <div className="w-24 h-16 bg-white p-2 rounded-lg flex items-center justify-center border border-[#313244]">
                                                                    <img src={item.Images} alt={item.Title} className="max-w-full max-h-full object-contain" />
                                                                </div>
                                                                <span className="text-xs font-bold text-[#a6adc8]">{item.Brand}</span>
                                                                <span className="text-xs sm:text-sm font-bold text-[#cdd6f4] line-clamp-2 text-center px-2">{item.Title}</span>
                                                            </div>
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {specRows
                                                    .filter(row => {
                                                        if (showOnlyDiffs) {
                                                            if (row.label === t('budget') || row.label === t('affinityScore')) return true;
                                                            const firstVal = row.getValue(comparisonList[0]);
                                                            const isDiff = comparisonList.some(item => row.getValue(item) !== firstVal);
                                                            if (!isDiff) return false;
                                                        }
                                                        if (!showAllSpecs && row.isSecondary) {
                                                            return false;
                                                        }
                                                        return true;
                                                    })
                                                    .map((row, rIdx) => {
                                                        const isDifferent = comparisonList.length > 1 && (() => {
                                                            const firstVal = row.getValue(comparisonList[0]);
                                                            return comparisonList.some(item => row.getValue(item) !== firstVal);
                                                        })();

                                                    return (
                                                        <tr key={rIdx} className={`border-b border-[#313244]/50 ${rIdx % 2 === 0 ? 'bg-[#313244]/15' : 'bg-transparent'}`}>
                                                            <td className={`p-3 text-xs font-bold ${isDifferent ? 'text-[#f9e2af]' : 'text-[#cdd6f4]'} flex items-center gap-1.5`}>
                                                                <span>{row.label}</span>
                                                                {isDifferent && (
                                                                    <span className="text-[9px] bg-[#f9e2af]/10 text-[#f9e2af] border border-[#f9e2af]/30 px-1 rounded-md font-medium uppercase tracking-wider">
                                                                        Diff
                                                                    </span>
                                                                )}
                                                            </td>
                                                            {!isDifferent ? (
                                                                <td colSpan={comparisonList.length} className="p-3 text-center text-xs sm:text-sm border-l border-[#313244]/50 text-[#cdd6f4]">
                                                                    {row.renderCustom ? (
                                                                        <div className="flex items-center justify-center w-full">
                                                                            {row.renderCustom(comparisonList[0], 0, false, false)}
                                                                        </div>
                                                                    ) : (
                                                                        <span>{row.getValue(comparisonList[0])}</span>
                                                                    )}
                                                                </td>
                                                            ) : (
                                                                comparisonList.map((item, idx) => {
                                                                    const isBest = (row.isBest && highlightBestSpecs) ? row.isBest(idx) : false;
                                                                    
                                                                    if (row.renderCustom) {
                                                                        return (
                                                                            <td key={item.Product_code} className={`p-3 text-xs sm:text-sm border-l border-[#313244]/50 vertical-align-middle min-w-[200px] ${isBest ? 'bg-[#a6e3a1]/10 border-l-2 border-l-[#a6e3a1]/80' : ''}`}>
                                                                                <div className="flex items-center justify-start w-full">
                                                                                    {row.renderCustom(item, idx, isBest, isDifferent)}
                                                                                </div>
                                                                            </td>
                                                                        );
                                                                    }

                                                                    let cellBgClass = '';
                                                                    let cellColorClass = 'text-[#a6adc8]';
                                                                    if (row.highlight) {
                                                                        cellColorClass = 'text-[#f9e2af] font-bold';
                                                                    }
                                                                    if (isBest) {
                                                                        cellColorClass = 'text-[#a6e3a1] font-extrabold';
                                                                        cellBgClass = 'bg-[#a6e3a1]/10 border-l-2 border-l-[#a6e3a1]/80';
                                                                    }

                                                                    return (
                                                                        <td key={item.Product_code} className={`p-3 text-center text-xs sm:text-sm border-l border-[#313244]/50 ${cellBgClass} ${cellColorClass}`}>
                                                                            <div className="flex items-center justify-center gap-1">
                                                                                <span>{row.getValue(item)}</span>
                                                                                {isBest && (
                                                                                    <span className="text-xs" title="Migliore / Best">🏆</span>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    );
                                                                })
                                                            )}
                                                        </tr>
                                                    );
                                                })}
                                                <tr className="bg-[#313244]/30">
                                                    <td className="p-4 text-xs font-bold text-[#cdd6f4]"></td>
                                                    {comparisonList.map((item, idx) => (
                                                        <td key={idx} className="p-4 text-center border-l border-[#313244]/50">
                                                            {item.Affiliate_link ? (
                                                                <a
                                                                    href={item.Affiliate_link}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-bold text-xs py-2 px-4 rounded-xl shadow-md transition duration-200 transform hover:scale-[1.02]"
                                                                >
                                                                    <span>{t('buy')}</span>
                                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                                    </svg>
                                                                </a>
                                                            ) : (
                                                                <span className="text-xs text-[#585b70] font-semibold">{t('notAvailable')}</span>
                                                            )}
                                                        </td>
                                                    ))}
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Mobile View Layout */}
                                    <div className="block md:hidden space-y-4">
                                        {/* Sticky Laptop Headers at the Top of the Scrollable Body */}
                                        <div className={`sticky top-0 z-20 bg-[#1e1e2e] pt-1 pb-3 border-b border-[#313244] mb-4 grid gap-2 ${comparisonList.length === 3 ? 'grid-cols-3' : comparisonList.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                            {comparisonList.map((item, idx) => {
                                                const badge = laptopBadges[idx % laptopBadges.length];
                                                return (
                                                    <div key={idx} className="bg-[#313244]/15 border border-[#313244]/50 rounded-xl p-2.5 flex flex-col justify-between relative min-w-0">
                                                        <button
                                                            onClick={() => handleToggleCompare(item)}
                                                            className="absolute top-1.5 right-1.5 text-[#a6adc8] hover:text-[#f38ba8] transition-colors"
                                                            title={t('close')}
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        </button>
                                                        <div className="flex items-center gap-2 mb-2 pr-3">
                                                            <div className="w-9 h-9 bg-white p-0.5 rounded flex items-center justify-center border border-[#313244] shrink-0">
                                                                <img src={item.Images} alt={item.Title} className="max-w-full max-h-full object-contain" />
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <span className={`inline-flex items-center justify-center px-1 rounded text-[9px] font-extrabold border ${badge.text} ${badge.bg} ${badge.border} mb-0.5`}>
                                                                    #{idx + 1}
                                                                </span>
                                                                <h4 className="text-[11px] font-bold text-[#a6adc8] truncate">{item.Brand}</h4>
                                                                <h3 className="text-xs font-bold text-[#cdd6f4] truncate">{item.Title.split(' ').slice(0, 2).join(' ')}</h3>
                                                            </div>
                                                        </div>
                                                        {item.Affiliate_link ? (
                                                            <a
                                                                href={item.Affiliate_link}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center justify-center gap-1 bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] text-[#1e1e2e] font-extrabold text-xs py-1.5 px-2 rounded-lg shadow-sm w-full text-center"
                                                            >
                                                                <span>{t('buy')}</span>
                                                                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                                </svg>
                                                            </a>
                                                        ) : (
                                                            <span className="text-[10px] text-[#585b70] font-semibold text-center py-1">{t('notAvailable')}</span>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Spec List */}
                                        <div className="bg-[#313244]/10 border border-[#313244]/30 rounded-2xl divide-y divide-[#313244]/20 overflow-hidden">
                                            {specRows
                                                .filter(row => {
                                                    if (showOnlyDiffs) {
                                                        if (row.label === t('budget') || row.label === t('affinityScore')) return true;
                                                        const firstVal = row.getValue(comparisonList[0]);
                                                        const isDiff = comparisonList.some(item => row.getValue(item) !== firstVal);
                                                        if (!isDiff) return false;
                                                    }
                                                    if (!showAllSpecs && row.isSecondary) {
                                                        return false;
                                                    }
                                                    return true;
                                                })
                                                .map((row, rIdx) => {
                                                    const firstVal = row.getValue(comparisonList[0]);
                                                    const isDifferent = comparisonList.length > 1 && comparisonList.some(item => row.getValue(item) !== firstVal);

                                                return (
                                                    <div key={rIdx} className="p-3">
                                                        <h3 className={`text-xs font-extrabold mb-1.5 flex items-center justify-between uppercase tracking-wider ${isDifferent ? 'text-[#f9e2af]' : 'text-[#cba6f7]'}`}>
                                                            <span>{row.label}</span>
                                                            {isDifferent && (
                                                                <span className="text-[9px] bg-[#f9e2af]/10 text-[#f9e2af] border border-[#f9e2af]/30 px-1.5 rounded font-medium uppercase tracking-normal">Diff</span>
                                                            )}
                                                        </h3>
                                                        {!isDifferent ? (
                                                            <div className="bg-[#1e1e2e]/45 p-3 rounded-lg border border-[#313244]/30 w-full text-center">
                                                                {row.renderCustom ? (
                                                                    row.renderCustom(comparisonList[0], 0, false, false)
                                                                ) : (
                                                                    <span className="text-xs font-semibold text-[#cdd6f4]">{row.getValue(comparisonList[0])}</span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className={`grid gap-2 ${comparisonList.length === 3 ? 'grid-cols-3' : comparisonList.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                                                {comparisonList.map((item, idx) => {
                                                                    const isBest = (row.isBest && highlightBestSpecs) ? row.isBest(idx) : false;
                                                                    let cellColorClass = 'text-[#a6adc8]';
                                                                    if (row.highlight) {
                                                                        cellColorClass = 'text-[#f9e2af] font-bold';
                                                                    }
                                                                    if (isBest) {
                                                                        cellColorClass = 'text-[#a6e3a1] font-extrabold';
                                                                    }

                                                                    const badge = laptopBadges[idx % laptopBadges.length];

                                                                    return (
                                                                        <div 
                                                                            key={item.Product_code} 
                                                                            className={`flex flex-col bg-[#1e1e2e]/45 p-2 rounded-lg border ${isBest ? 'border-[#a6e3a1]/40 bg-[#a6e3a1]/10 border-l-2 border-l-[#a6e3a1]/80' : 'border-[#313244]/30'} min-w-0`}
                                                                        >
                                                                            <span className={`font-bold text-[9px] mb-0.5 flex items-center gap-1 ${badge.text}`}>
                                                                                <span className={`w-1.5 h-1.5 rounded-full ${badge.text.replace('text-', 'bg-')}`} />
                                                                                #{idx + 1}
                                                                            </span>
                                                                            {row.renderCustom ? (
                                                                                row.renderCustom(item, idx, isBest, isDifferent)
                                                                            ) : (
                                                                                <div className={`flex items-center gap-0.5 truncate ${cellColorClass}`}>
                                                                                    <span className="truncate text-xs font-semibold">{row.getValue(item)}</span>
                                                                                    {isBest && <span className="text-xs shrink-0">🏆</span>}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Expand/Collapse Button (for both desktop and mobile layouts) */}
                                    <div className="flex justify-center mt-6">
                                        <button
                                            ref={expandButtonRef}
                                            type="button"
                                            onClick={() => setShowAllSpecs(prev => !prev)}
                                            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-[#313244] border border-[#45475a] text-[#cba6f7] hover:bg-[#313244]/80 hover:border-[#cba6f7]/45 transition-all duration-300 shadow-sm flex items-center space-x-1.5"
                                        >
                                            <span>{showAllSpecs ? '↑' : '↓'}</span>
                                            <span>
                                                {showAllSpecs 
                                                    ? (t('showLessSpecs') || 'Mostra meno specifiche') 
                                                    : (t('showAllSpecs') || 'Mostra tutte le specifiche')}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
}
