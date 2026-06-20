import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { Laptop } from "../types/Laptop";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCPUName, formatGPUName, formatOSName, formatStorageName, getCpuPerformance, getGpuPerformance } from '../utils/formatters';
import {
    Cpu,
    HardDrive,
    Monitor,
    Zap,
    Weight,
    Laptop as LaptopIcon,
    Calendar,
    Tag,
    Maximize,
    Hand,
    RotateCcw,
    ShoppingCart,
    ExternalLink,
    CheckCircle2,
    AlertTriangle
} from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import {useLanguage} from "@/context/LanguageContext.tsx";
import { getSimpleSpecExplanations, getSimpleModeLabels } from '../utils/simpleSpecs';
import { StoreModal } from './StoreModal';

interface Props {
    laptopGroup: Laptop[];
    comparisonList: Laptop[];
    onToggleCompare: (laptop: Laptop) => void;
    activeTags?: Array<{ id: string; label: string; emoji: string }>;
}

interface SpecItem {
    key: keyof Laptop;
    icon: React.ComponentType<LucideProps>;
    label: string;
    value: React.ReactNode;
    iconColor: string;
}

const isSpecAvailable = (val: any): boolean => {
    if (val === undefined || val === null || val === "N/D" || val === "") {
        return false;
    }
    return !(typeof val === 'number' && val === 0);

};

const LaptopCard: React.FC<Props> = ({ laptopGroup, comparisonList, onToggleCompare, activeTags = [] }) => {
    const { t, language } = useLanguage();
    const [simpleMode, setSimpleMode] = useState(false);
    const modeLabels = getSimpleModeLabels(language);
    const [showStores, setShowStores] = useState(false);
    // State for selected configuration
    const [selectedIdx, setSelectedIdx] = useState(0);
    // State to delay showing the card until the image is loaded
    const [imageLoaded, setImageLoaded] = useState(false);
    // State to track if the card has scrolled into view
    const [isVisible, setIsVisible] = useState(false);

    const cardRef = useRef<HTMLDivElement>(null);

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
        if (language === 'it') return '⚠️ Integrata - Limite Gaming';
        if (language === 'es') return '⚠️ Integrada - Límite de Juego';
        if (language === 'fr') return '⚠️ Intégrée - Limite Jeu';
        if (language === 'de') return '⚠️ Integriert - Gaming-Limit';
        return '⚠️ Integrated - Gaming Limit';
    }, [language]);


    /**
     * parseRamValue
     * - Extracts a numeric RAM value (in GB) from a string or number.
     * - If RAM is missing or cannot be parsed, returns a large number so that
     *   unknown RAMs appear at the end of an ascending sort.
     *
     * Examples:
     *  - "32", "32GB", "32 GB" -> 32
     *  - 16 -> 16
     *  - undefined / "N/D" -> Number.MAX_SAFE_INTEGER
     */
    const parseRamValue = (ram: string | number | undefined | null): number => {
        if (typeof ram === 'number') return ram;
        if (!ram) return Number.MAX_SAFE_INTEGER;
        const matched = String(ram).match(/(\d+(\.\d+)?)/);
        if (matched) return parseFloat(matched[1]);
        return Number.MAX_SAFE_INTEGER;
    };

    /**
     * sortedLaptopGroup
     * - Returns a new array (memoized) with configurations sorted by RAM ascending.
     *   That means 4, 8, 16, 32, 64 ... (so 32 will come before 64).
     * - Tiebreaker: price ascending (if available), otherwise preserves relative order.
     * - We never mutate the original `laptopGroup` prop.
     */
    const sortedLaptopGroup = useMemo(() => {
        return [...laptopGroup].sort((a, b) => {
            const ra = parseRamValue(a.RAM);
            const rb = parseRamValue(b.RAM);
            if (ra !== rb) return ra - rb; // ascending: smaller RAM first
            const pa = a.Price ?? Number.MAX_SAFE_INTEGER;
            const pb = b.Price ?? Number.MAX_SAFE_INTEGER;
            return pa - pb;
        });
    }, [laptopGroup]);



    // If the selected index is out of range after sorting/prop changes, reset to 0.
    useEffect(() => {
        if (selectedIdx >= sortedLaptopGroup.length) {
            setSelectedIdx(0);
        }
    }, [sortedLaptopGroup, selectedIdx]);

    const laptop = sortedLaptopGroup[selectedIdx] || sortedLaptopGroup[0] || ({} as Laptop);

    // Wait until the image is loaded to prevent flashes and layout shifts
    useEffect(() => {
        let isCurrent = true;
        if (!laptop.Images) {
            setImageLoaded(true);
            return;
        }

        const img = new Image();
        img.src = laptop.Images;
        if (img.complete) {
            setImageLoaded(true);
        } else {
            setImageLoaded(false);
            img.onload = () => {
                if (isCurrent) setImageLoaded(true);
            };
            img.onerror = () => {
                if (isCurrent) setImageLoaded(true);
            };
        }

        return () => {
            isCurrent = false;
        };
    }, [laptop.Images]);

    // Intersection observer to trigger entrance animation when user scrolls down
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect(); // keep visible once intersected
                }
            },
            {
                threshold: 0.1,
                rootMargin: '0px 0px -50px 0px'
            }
        );

        if (cardRef.current) {
            observer.observe(cardRef.current);
        }

        return () => {
            observer.disconnect();
        };
    }, []);
    const score = (laptop && (laptop as Laptop).Score) ? (laptop as Laptop).Score : 0;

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

    const parseStorageValue = (storage: string | undefined | null): number => {
        if (!storage) return Number.MAX_SAFE_INTEGER;
        const clean = String(storage).toLowerCase();
        let totalVal = 0;
        // Find all numbers followed by gb or tb
        const matches = clean.matchAll(/(\d+(\.\d+)?)\s*(gb|tb)/g);
        let hasMatch = false;
        for (const match of matches) {
            hasMatch = true;
            const num = parseFloat(match[1]);
            const unit = match[3];
            if (unit === 'tb') {
                totalVal += num * 1024;
            } else {
                totalVal += num;
            }
        }
        if (hasMatch) return totalVal;
        return Number.MAX_SAFE_INTEGER;
    };

    const uniqueSpecs = useMemo(() => {
        const getUnique = (key: keyof Laptop) => {
            const values = new Set<any>();
            sortedLaptopGroup.forEach(l => {
                const val = l[key];
                if (val !== undefined && val !== null && val !== "N/D" && val !== 0 && val !== "") {
                    values.add(val);
                }
            });
            const arr = Array.from(values);
            if (key === 'RAM') {
                return arr.sort((a, b) => parseRamValue(String(a)) - parseRamValue(String(b)));
            }
            if (key === 'Storage') {
                return arr.sort((a, b) => parseStorageValue(String(a)) - parseStorageValue(String(b)));
            }
            if (key === 'Price' || key === 'Year' || key === 'ScreenSize' || key === 'ItemWeightKg') {
                return arr.sort((a, b) => Number(a) - Number(b));
            }
            return arr.sort((a, b) => String(a).localeCompare(String(b)));
        };

        return {
            CPU: getUnique('CPU'),
            RAM: getUnique('RAM'),
            GPU: getUnique('GPU'),
            Storage: getUnique('Storage'),
            OS: getUnique('OS'),
            ScreenSize: getUnique('ScreenSize'),
            Year: getUnique('Year'),
            Resolution: getUnique('Resolution'),
            Touchscreen: getUnique('Touchscreen'),
            Convertible: getUnique('Convertible'),
            Brand: getUnique('Brand'),
            ItemWeightKg: getUnique('ItemWeightKg'),
        };
    }, [sortedLaptopGroup]);

    const handleSpecSelect = (key: keyof Laptop, targetValue: any) => {
        let bestIdx = -1;
        let highestScore = -1;

        const matchKeys: (keyof Laptop)[] = [
            'CPU', 'RAM', 'GPU', 'Storage', 'OS', 'ScreenSize', 'Year',
            'Resolution', 'Touchscreen', 'Convertible', 'Brand', 'ItemWeightKg'
        ];

        sortedLaptopGroup.forEach((l, idx) => {
            if (String(l[key]) !== String(targetValue)) return;

            let currentScore = 0;
            matchKeys.forEach(k => {
                if (k === key) return;
                if (String(l[k]) === String(laptop[k])) {
                    currentScore++;
                }
            });

            if (currentScore > highestScore) {
                highestScore = currentScore;
                bestIdx = idx;
            }
        });

        if (bestIdx !== -1) {
            setSelectedIdx(bestIdx);
        }
    };

    const renderSpecChips = (
        key: keyof Laptop,
        currentValue: any,
        formatter: (val: any) => string,
        activeColorClass: string
    ) => {
        const options = uniqueSpecs[key as keyof typeof uniqueSpecs] || [];
        if (options.length > 1) {
            return (
                <div className="flex flex-wrap gap-1 mt-1">
                    {options.map(opt => {
                        const isSelected = String(opt) === String(currentValue);
                        return (
                            <button
                                key={String(opt)}
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpecSelect(key, opt);
                                }}
                                className={`text-[10px] px-2 py-0.5 rounded font-bold transition-all duration-300 border active:scale-95 transform cursor-pointer ${
                                    isSelected
                                        ? `bg-[#1e1e2e] ${activeColorClass} border-current/30 shadow-md`
                                        : 'bg-transparent text-[#a6adc8] border-[#313244] hover:bg-[#313244]/40 hover:border-[#45475a] hover:text-[#cdd6f4]'
                                }`}
                            >
                                {formatter(opt)}
                            </button>
                        );
                    })}
                </div>
            );
        }
        return currentValue ? formatter(currentValue) : t('notAvailable');
    };

    // Formatters are now imported from ../utils/formatters





    // === Affinity Badge Colors ===
    const getScoreBadgeClasses = (score: number): string => {
        if (score >= 75) return "bg-[#11111b]/85 text-[#a6e3a1] border-[#a6e3a1]/30 hover:border-[#a6e3a1]/55 transition-colors";
        if (score >= 50) return "bg-[#11111b]/85 text-[#f9e2af] border-[#f9e2af]/30 hover:border-[#f9e2af]/55 transition-colors";
        return "bg-[#11111b]/85 text-[#f38ba8] border-[#f38ba8]/30 hover:border-[#f38ba8]/55 transition-colors";
    };

    // === BUTTON COLORS ===
    // Use Catppuccin Mocha palette for all buttons
    const primaryButtonClass = "bg-[#cba6f7] hover:bg-[#b4befe] text-[#1e1e2e] font-bold shadow-md border-0";
    const disabledButtonClass = "bg-[#313244] text-[#a6adc8] cursor-not-allowed border-0";

    // === SPECS ===
    const specs: SpecItem[] = [
        {
            key: 'CPU',
            icon: Cpu,
            label: "CPU",
            value: renderSpecChips('CPU', laptop.CPU, (val) => formatCPUName(String(val)), 'text-[#cba6f7]'),
            iconColor: "text-[#cba6f7]"
        },
        {
            key: 'RAM',
            icon: Zap,
            label: t('ramLabel'),
            value: renderSpecChips('RAM', laptop.RAM, (val) => `${parseFloat(String(val))} GB`, 'text-[#a6e3a1]'),
            iconColor: "text-[#a6e3a1]"
        },
        {
            key: 'GPU',
            icon: Cpu, // GPU keeps Cpu icon
            label: t('gpu'),
            value: renderSpecChips('GPU', laptop.GPU, (val) => formatGPUName(String(val), t('gpuIntegrated')), 'text-[#89b4fa]'),
            iconColor: "text-[#89b4fa]"
        },
        {
            key: 'Storage',
            icon: HardDrive,
            label: t('storage'),
            value: renderSpecChips('Storage', laptop.Storage, (val) => formatStorageName(String(val)), 'text-[#f5c2e7]'),
            iconColor: "text-[#f5c2e7]"
        },
        {
            key: 'ScreenSize',
            icon: Monitor,
            label: t('screen'),
            value: renderSpecChips('ScreenSize', laptop.ScreenSize, (val) => val != null ? String(parseFloat(Number(val).toFixed(1))).replace('"', '') : t('notAvailable'), 'text-[#89dceb]'),
            iconColor: "text-[#89dceb]"
        },
        {
            key: 'OS',
            icon: LaptopIcon,
            label: t('os'),
            value: renderSpecChips('OS', laptop.OS, (val) => formatOSName(String(val)), 'text-[#94e2d5]'),
            iconColor: "text-[#94e2d5]"
        },
        {
            key: 'Year',
            icon: Calendar,
            label: t('year'),
            value: renderSpecChips('Year', laptop.Year, (val) => val && val !== 0 ? val.toString() : t('notAvailable'), 'text-[#f9e2af]'),
            iconColor: "text-[#f9e2af]"
        },
        {
            key: 'Brand',
            icon: Tag,
            label: t('brand'),
            value: renderSpecChips('Brand', laptop.Brand, (val) => String(val), 'text-[#fab387]'),
            iconColor: "text-[#fab387]"
        },
        {
            key: 'ItemWeightKg',
            icon: Weight,
            label: t('weight'),
            value: renderSpecChips('ItemWeightKg', laptop.ItemWeightKg, (val) => val ? `${parseFloat(Number(val).toFixed(2))} kg` : t('notAvailable'), 'text-[#eba0ac]'),
            iconColor: "text-[#eba0ac]"
        },
        {
            key: 'Resolution',
            icon: Maximize,
            label: t('resolution'),
            value: renderSpecChips('Resolution', laptop.Resolution, (val) => String(val), 'text-[#b4befe]'),
            iconColor: "text-[#b4befe]"
        },
        {
            key: 'Touchscreen',
            icon: Hand,
            label: t('touchscreen'),
            value: renderSpecChips('Touchscreen', laptop.Touchscreen, (val) => val ? t('yes') : t('no'), 'text-[#f38ba8]'),
            iconColor: "text-[#f38ba8]"
        },
        {
            key: 'Convertible',
            icon: RotateCcw,
            label: t('convertible'),
            value: renderSpecChips('Convertible', laptop.Convertible, (val) => val ? t('yes') : t('no'), 'text-[#f2cdcd]'),
            iconColor: "text-[#f2cdcd]"
        },
    ];




    // === RENDERS ===
    const renderLaptopImage = () => {
        const displayScore = Math.round(score);
        return (
            <div className="relative flex justify-center items-center bg-[#181825] rounded-2xl p-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)] min-h-[120px] transition-all duration-300 hover:shadow-md group">
                {score >= 60 ? (
                    <div className={`absolute top-2 left-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm flex items-center gap-1.5 z-10 border backdrop-blur-xs select-none ${getScoreBadgeClasses(score)}`}>
                        <span>{displayScore}%</span>
                        <span className="text-[8px] opacity-85 uppercase tracking-wider font-extrabold">{t('affinityScore')}</span>
                    </div>
                ) : (
                    <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm flex items-center gap-1.5 z-10 border backdrop-blur-xs select-none bg-[#11111b]/85 text-[#a6adc8] border-[#313244]/55 hover:border-[#a6adc8]/35 transition-colors">
                        <span>{seeWhyItMatchesLabel}</span>
                    </div>
                )}

                <a href={laptop.Affiliate_link || "#"} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-full h-full">
                    <img
                        src={laptop.Images}
                        alt={laptop.Title}
                        className="max-h-24 w-auto object-contain transition-all duration-500 ease-out cursor-pointer filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.15)] group-hover:scale-110 group-hover:-rotate-1 group-hover:drop-shadow-[0_8px_16px_rgba(0,0,0,0.25)]"
                        loading="lazy"
                        onLoad={() => setImageLoaded(true)}
                        onError={() => setImageLoaded(true)}
                    />
                </a>
            </div>
        );
    };

    const renderTitle = () => {
        return (
            <div className="flex flex-col justify-between min-h-[64px]">
                <h3 className="text-base font-bold text-[#cdd6f4] leading-snug">
                    {laptop.Title}
                </h3>
            </div>
        );
    };

    const renderPriceAndActionRow = () => {
        const hasDiscount = laptop.OldPrice && laptop.OldPrice > laptop.Price && laptop.Price > 0;
        const discountPct = hasDiscount
            ? Math.round(((laptop.OldPrice! - laptop.Price) / laptop.OldPrice!) * 100)
            : 0;
        return (
        <div className="flex justify-between items-center gap-4 mt-1">
            <div className="flex flex-col shrink-0">
                {hasDiscount && (
                    <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[#a6adc8] line-through text-sm">
                            €{laptop.OldPrice!.toLocaleString()}
                        </span>
                        <span className="bg-[#f38ba8]/20 text-[#f38ba8] text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-[#f38ba8]/40">
                            -{discountPct}%
                        </span>
                    </div>
                )}
                <span className="text-[#f9e2af] font-extrabold text-xl">
                    {laptop.Price ? `€${laptop.Price.toLocaleString()}` : t('notAvailable')}
                </span>
            </div>
            {laptop.Affiliate_link ? (
                laptop.Store && laptop.Store.toLowerCase() === "google" ? (
                    <a
                        href={laptop.Affiliate_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 max-w-[160px]"
                    >
                        <Button
                            size="sm"
                            className={`w-full flex items-center justify-center gap-2 ${primaryButtonClass}`}
                        >
                            <ExternalLink className="w-4 h-4 text-[#1e1e2e]" />
                            {t('searchGoogle')}
                        </Button>
                    </a>
                ) : (
                    <Button
                        onClick={() => setShowStores(true)}
                        size="sm"
                        className={`flex-1 max-w-[160px] flex items-center justify-center gap-2 ${primaryButtonClass}`}
                    >
                        <ShoppingCart className="w-4 h-4 text-[#1e1e2e]" />
                        {t('buy')}
                    </Button>
                )
            ) : (
                <Button className={`flex-1 max-w-[160px] ${disabledButtonClass}`} variant="secondary" disabled>
                    {t('notAvailable')}
                </Button>
            )}
        </div>
        );
    };

    const renderMatchExplanation = () => {
        const reasons = Array.isArray(laptop.MatchReasons) ? laptop.MatchReasons.filter(Boolean).slice(0, 3) : [];
        const tradeoffs = Array.isArray(laptop.Tradeoffs) ? laptop.Tradeoffs.filter(Boolean).slice(0, 2) : [];

        if (reasons.length === 0 && tradeoffs.length === 0) {
            return null;
        }

        const title = language === 'it'
            ? 'Perché è adatto'
            : language === 'es'
            ? 'Por qué encaja'
            : language === 'fr'
            ? 'Pourquoi il convient'
            : language === 'de'
            ? 'Warum es passt'
            : 'Why it matches';

        const tradeoffTitle = language === 'it'
            ? 'Da valutare'
            : language === 'es'
            ? 'A considerar'
            : language === 'fr'
            ? 'À vérifier'
            : language === 'de'
            ? 'Zu beachten'
            : 'Tradeoffs';

        return (
            <div className="rounded-2xl bg-[#11111b]/35 border border-[#313244]/55 p-3.5 space-y-3">
                {reasons.length > 0 && (
                    <div>
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#a6e3a1] font-extrabold mb-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{title}</span>
                        </div>
                        <ul className="space-y-1.5 list-none pl-0">
                            {reasons.map((reason, index) => (
                                <li key={`reason-${index}`} className="text-xs text-[#cdd6f4] leading-relaxed flex items-start gap-2">
                                    <span className="text-[#a6e3a1] mt-0.5 shrink-0">✓</span>
                                    <span>{reason}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {tradeoffs.length > 0 && (
                    <div className={reasons.length > 0 ? 'border-t border-[#313244]/45 pt-3' : ''}>
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#f9e2af] font-extrabold mb-1.5">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{tradeoffTitle}</span>
                        </div>
                        <ul className="space-y-1.5 list-none pl-0">
                            {tradeoffs.map((tradeoff, index) => (
                                <li key={`tradeoff-${index}`} className="text-xs text-[#cdd6f4] leading-relaxed flex items-start gap-2">
                                    <span className="text-[#f9e2af] mt-0.5 shrink-0">⚠</span>
                                    <span>{tradeoff}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        );
    };

    const renderSpecsGrid = () => {
        const availableSpecs = specs.filter(spec => isSpecAvailable(laptop[spec.key]));
        const cpuSpec = availableSpecs.find(spec => spec.key === 'CPU');
        const gpuSpec = availableSpecs.find(spec => spec.key === 'GPU');
        const otherSpecs = availableSpecs.filter(spec => spec.key !== 'CPU' && spec.key !== 'GPU');

        const renderSpec = (spec: SpecItem, wide = false, key?: string) => {
            if (!spec) return null;
            const IconComponent = spec.icon;
            const isCpu = spec.key === 'CPU';
            const isGpu = spec.key === 'GPU';
            const isElevated = elevatedSpecKeys.has(spec.key);
            const gamingActive = activeTags.some(t => t.id === 'gaming');
            const isIntegratedGPU = !laptop.DedicatedGPU;

            // Performance progress bar
            let performanceBar = null;
            if (isCpu) {
                const perf = getCpuPerformance(laptop.CPU, laptop.Category);
                performanceBar = (
                    <div className="mt-2.5 w-full">
                        <div className="flex justify-between text-[9px] text-[#a6adc8] mb-0.5 font-bold">
                            <span>{t('performance') || 'Performance'}</span>
                            <span>{perf.score}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#11111b] overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-[#cba6f7] to-[#b4befe] rounded-full transition-all duration-500"
                                style={{ width: `${perf.score}%` }}
                            />
                        </div>
                    </div>
                );
            } else if (isGpu) {
                const perf = getGpuPerformance(laptop.GPU, laptop.Category);
                performanceBar = (
                    <div className="mt-2.5 w-full">
                        <div className="flex justify-between text-[9px] text-[#a6adc8] mb-0.5 font-bold">
                            <span>{t('performance') || 'Performance'}</span>
                            <span>{perf.score}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#11111b] overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-[#89b4fa] to-[#b4befe] rounded-full transition-all duration-500"
                                style={{ width: `${perf.score}%` }}
                            />
                        </div>
                    </div>
                );
            }

            return (
                <div
                    key={key}
                    className={`relative bg-[#11111b]/35 border rounded-xl p-3 backdrop-blur-sm transition-all duration-300 ${
                        isElevated
                            ? "border-[#cba6f7]/50 bg-[#cba6f7]/5 shadow-[0_0_12px_rgba(203,166,247,0.05)]"
                            : "border-[#313244]/50 hover:border-[#45475a]/60"
                    } ${wide ? "col-span-2" : ""}`}
                >
                    {isElevated && (
                        <span className="absolute top-2 right-2 text-[8px] uppercase tracking-wider font-extrabold text-[#cba6f7] bg-[#cba6f7]/10 px-1.5 py-0.5 rounded-md border border-[#cba6f7]/25 select-none">
                            {mostRelevantLabel}
                        </span>
                    )}
                    <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap pr-16">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <IconComponent className={`w-3.5 h-3.5 ${spec.iconColor} shrink-0`} />
                            <span className="font-bold text-[10px] text-[#a6adc8] uppercase tracking-wider truncate">
                                {spec.label}
                            </span>
                        </div>
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold ml-5 text-[#cdd6f4] whitespace-normal break-words leading-tight flex flex-col gap-1">
                        <div>{spec.value}</div>
                        {isGpu && gamingActive && isIntegratedGPU && (
                            <span className="text-[10px] font-extrabold text-[#f38ba8] bg-[#f38ba8]/10 px-2 py-0.5 rounded border border-[#f38ba8]/30 mt-1 self-start select-none">
                                {gamingWarningLabel}
                            </span>
                        )}
                    </div>
                    {performanceBar}
                </div>
            );
        };

        return (
            <div className="grid grid-cols-2 gap-3">
                {cpuSpec && renderSpec(cpuSpec, true, 'CPU')}
                {gpuSpec && renderSpec(gpuSpec, true, 'GPU')}
                {otherSpecs.map(spec => {
                    const isElevated = elevatedSpecKeys.has(spec.key);
                    return renderSpec(spec, isElevated, spec.key);
                })}
            </div>
        );
    };

    const renderSimpleSpecs = () => {
        const simpleExplanations = getSimpleSpecExplanations(laptop, language);
        
        const simpleItems = [
            {
                key: 'CPU',
                icon: Cpu,
                iconColor: 'text-[#cba6f7]'
            },
            {
                key: 'RAM',
                icon: Zap,
                iconColor: 'text-[#a6e3a1]'
            },
            {
                key: 'GPU',
                icon: Cpu,
                iconColor: 'text-[#89b4fa]'
            },
            {
                key: 'Storage',
                icon: HardDrive,
                iconColor: 'text-[#f5c2e7]'
            },
            {
                key: 'Weight',
                icon: Weight,
                iconColor: 'text-[#eba0ac]'
            }
        ];

        return (
            <div className="flex flex-col gap-3.5 bg-[#11111b]/35 border border-[#313244]/50 rounded-2xl p-4">
                {simpleItems.map((item, idx) => {
                    const data = simpleExplanations[item.key];
                    if (!data) return null;
                    const IconComponent = item.icon;

                    return (
                        <div
                            key={item.key}
                            className={`flex gap-3 ${idx !== 0 ? 'border-t border-[#313244]/40 pt-3.5' : ''}`}
                        >
                            <div className="flex-shrink-0 mt-0.5">
                                <div className="p-1.5 rounded-lg bg-[#313244]/30 border border-[#45475a]/30">
                                    <IconComponent className={`w-3.5 h-3.5 ${item.iconColor}`} />
                                </div>
                            </div>
                            <div className="min-w-0 flex-1">
                                <h4 className="text-[10px] font-bold text-[#a6adc8] uppercase tracking-wider mb-0.5">
                                    {data.label}
                                </h4>
                                <p className="text-xs font-semibold text-[#cdd6f4] leading-relaxed">
                                    {data.value}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    // === MAIN ===
    return (
        <div className="h-full">
            <Card 
                ref={cardRef}
                className={`relative flex flex-col h-full shadow-lg rounded-2xl overflow-hidden border bg-[#1e1e2e]/80 backdrop-blur-md border-[#313244]/80 hover:scale-[1.01] hover:border-[#cba6f7]/40 hover:shadow-2xl hover:shadow-[#cba6f7]/5 transition-all duration-500 transform ${
                    (imageLoaded && isVisible) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8 pointer-events-none'
                }`}
            >
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onToggleCompare(laptop);
                    }}
                    className={`absolute top-4 right-4 z-10 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-200 border cursor-pointer ${
                        isCompared
                            ? 'bg-[#cba6f7] text-[#1e1e2e] border-[#cba6f7] shadow-md'
                            : 'bg-[#313244]/85 backdrop-blur-sm text-[#cdd6f4] border-[#45475a] hover:border-[#cba6f7] hover:text-[#cba6f7] hover:bg-[#313244]'
                    }`}
                >
                    <span className="w-3 h-3 rounded-full border border-current flex items-center justify-center transition-all">
                        {isCompared && (
                            <svg className="w-1.5 h-1.5 fill-current" viewBox="0 0 20 20">
                                <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                            </svg>
                        )}
                    </span>
                    <span>{t('compareLabel')}</span>
                </button>
                <CardContent className="flex flex-col flex-1 pt-14 px-6 pb-6 gap-5">
                    {renderLaptopImage()}

                    {renderTitle()}
                    {renderPriceAndActionRow()}
                    {renderMatchExplanation()}

                    {/* Specifications Mode Toggle */}
                    {(() => {
                        const availableTechSpecsCount = specs.filter(spec => isSpecAvailable(laptop[spec.key])).length;
                        const extraSpecsCount = availableTechSpecsCount - 5;
                        const techLabelToDisplay = (simpleMode && extraSpecsCount > 0)
                            ? `${modeLabels.tech} (+${extraSpecsCount})`
                            : modeLabels.tech;

                        return (
                            <div className="flex justify-center p-0.5 rounded-xl bg-[#11111b]/55 border border-[#313244]/50 select-none mt-2">
                                <button
                                    type="button"
                                    onClick={() => setSimpleMode(true)}
                                    className={`flex-1 text-center py-1.5 rounded-lg text-[11px] font-extrabold transition-all duration-300 cursor-pointer ${
                                        simpleMode 
                                            ? 'bg-[#cba6f7] text-[#1e1e2e] shadow-md' 
                                            : 'text-[#bac2de] hover:text-[#cdd6f4]'
                                    }`}
                                >
                                    {modeLabels.simple}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSimpleMode(false)}
                                    className={`flex-1 text-center py-1.5 rounded-lg text-[11px] font-extrabold transition-all duration-300 cursor-pointer ${
                                        !simpleMode 
                                            ? 'bg-[#cba6f7] text-[#1e1e2e] shadow-md' 
                                            : 'text-[#bac2de] hover:text-[#cdd6f4]'
                                    }`}
                                >
                                    {techLabelToDisplay}
                                </button>
                            </div>
                        );
                    })()}

                    {simpleMode ? renderSimpleSpecs() : renderSpecsGrid()}
                </CardContent>
            </Card>
            <StoreModal isOpen={showStores} onClose={() => setShowStores(false)} laptop={laptop} />
        </div>
    );
};
export default LaptopCard;
