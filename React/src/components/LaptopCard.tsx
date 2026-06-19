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
    X,
    CheckCircle2,
    AlertTriangle,
    ShieldCheck,
    Truck,
    Clock
} from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import {useLanguage} from "@/context/LanguageContext.tsx";
import { getSimpleSpecExplanations, getSimpleModeLabels } from '../utils/simpleSpecs';

interface Props {
    laptopGroup: Laptop[];
    comparisonList: Laptop[];
    onToggleCompare: (laptop: Laptop) => void;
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

const LaptopCard: React.FC<Props> = ({ laptopGroup, comparisonList, onToggleCompare }) => {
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

    const getStoreLogo = (storeName: string) => {
        const name = storeName?.toLowerCase() || "";
        const logoMap: Record<string, { url: string; alt: string }> = {
            amazon: {
                url: "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg",
                alt: "Amazon"
            },
            euronics: {
                url: "https://www.euronics.it/on/demandware.static/Sites-euronics-Site/-/default/dw9c358eab/images/logo.svg",
                alt: "Euronics"
            },
            "acer it": {
                url: "https://static2-ecemea.acer.com/media/logo/default/acer_logo.png",
                alt: "Acer IT"
            },
            acer: {
                url: "https://static2-ecemea.acer.com/media/logo/default/acer_logo.png",
                alt: "Acer IT"
            }
        };
        return logoMap[name] || { url: "", alt: storeName || "Store" };
    };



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

    const stores: { name: string; price: number; url: string; logoUrl: string; trusted: boolean; shipping?: string; availability?: string; deliveryTime?: string; alt?: string }[] = [
        {
            name: laptop.Store || "Unknown",
            price: laptop.Price || 0,
            url: laptop.Affiliate_link || "#",
            logoUrl: getStoreLogo(laptop.Store || "").url,
            alt: getStoreLogo(laptop.Store || "").alt,
            shipping: "Gratuita",
            availability: "Disponibile",
            deliveryTime: "1-3 giorni",
            trusted: true
        },
    ].filter(store => store.price > 0);


    // === RENDERS ===
    const renderLaptopImage = () => {
        const displayScore = Math.round(score);
        return (
            <div className="relative flex justify-center items-center bg-white rounded-2xl p-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.06)] min-h-[120px] transition-all duration-300 hover:shadow-md group">
                <div className={`absolute top-2 left-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm flex items-center gap-1.5 z-10 border backdrop-blur-xs select-none ${getScoreBadgeClasses(score)}`}>
                    <span>{displayScore}%</span>
                    <span className="text-[8px] opacity-85 uppercase tracking-wider font-extrabold">{t('affinityScore')}</span>
                </div>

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

    const renderPriceAndActionRow = () => (
        <div className="flex justify-between items-center gap-4 mt-1">
            <span className="text-[#f9e2af] font-extrabold text-xl shrink-0">
                {laptop.Price ? `€${laptop.Price.toLocaleString()}` : t('notAvailable')}
            </span>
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
                    className={`bg-[#11111b]/35 border border-[#313244]/50 hover:border-[#45475a]/60 rounded-xl p-3 backdrop-blur-sm transition-all duration-300 ${wide ? "col-span-2" : ""}`}
                >
                    <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <IconComponent className={`w-3.5 h-3.5 ${spec.iconColor} shrink-0`} />
                            <span className="font-bold text-[10px] text-[#a6adc8] uppercase tracking-wider truncate">
                                {spec.label}
                            </span>
                        </div>
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold ml-5 text-[#cdd6f4] whitespace-normal break-words leading-tight">
                        {spec.value}
                    </div>
                    {performanceBar}
                </div>
            );
        };

        return (
            <div className="grid grid-cols-2 gap-3">
                {cpuSpec && renderSpec(cpuSpec, true, 'CPU')}
                {gpuSpec && renderSpec(gpuSpec, true, 'GPU')}
                {otherSpecs.map(spec => renderSpec(spec, false, spec.key))}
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

    const getStoreDetailsTranslations = () => {
        const lang = language || 'en';
        switch (lang) {
            case 'it':
                return {
                    shippingLabel: "Spedizione",
                    shippingVal: "Gratuita",
                    availabilityLabel: "Disponibilità",
                    availabilityVal: "Disponibile",
                    deliveryLabel: "Consegna",
                    deliveryVal: "1-3 giorni lavorativi",
                    proceedButton: `Procedi su ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Reindirizzamento sicuro al partner ufficiale",
                    affiliateNotice: "Cliccando sul link verrai reindirizzato al sito del venditore. Potremmo ricevere una commissione senza alcun costo aggiuntivo per te.",
                    specDisclaimer: "Nota: Prezzi, immagini e specifiche sono indicativi e aggiornati periodicamente; quelli visualizzati sul sito del venditore al momento del pagamento sono definitivi. I punteggi di affinità sono stime algoritmiche a scopo illustrativo e non costituiscono una garanzia o un consiglio professionale.",
                    legalNotes: "FindYourLaptop non vende direttamente alcun prodotto né gestisce le transazioni. I marchi, i loghi e i marchi registrati appartengono ai legittimi proprietari. Eventuali reclami, spedizioni, resi o problemi di garanzia devono essere gestiti direttamente con l'assistenza clienti del venditore finale."
                };
            case 'es':
                return {
                    shippingLabel: "Envío",
                    shippingVal: "Gratis",
                    availabilityLabel: "Disponibilidad",
                    availabilityVal: "Disponible",
                    deliveryLabel: "Entrega",
                    deliveryVal: "1-3 días laborables",
                    proceedButton: `Ir a ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Redirección segura al socio oficial",
                    affiliateNotice: "Al hacer clic en el enlace se le redirigirá al sitio del vendedor. Podemos recibir una comisión sin costo adicional para usted.",
                    specDisclaimer: "Nota: Los precios, imágenes y especificaciones son indicativos y se actualizan periódicamente; los que se muestran en el sitio web del vendedor al finalizar la compra son definitivos. Las puntuaciones de afinidad son estimaciones algorítmicas con fines ilustrativos y no constituyen una garantía de compatibilidad ni asesoramiento profesional.",
                    legalNotes: "FindYourLaptop no vende ningún producto directamente ni procesa transacciones. Todas las marcas comerciales, logotipos y marcas registradas pertenecen a sus respectivos propietarios. Cualquier reclamación, envío, devolución o problema de garantía debe gestionarse directamente con el servicio de atención al cliente del vendedor final."
                };
            case 'fr':
                return {
                    shippingLabel: "Livraison",
                    shippingVal: "Gratuite",
                    availabilityLabel: "Disponibilité",
                    availabilityVal: "En stock",
                    deliveryLabel: "Remise",
                    deliveryVal: "1-3 jours ouvrables",
                    proceedButton: `Aller sur ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Redirection sécurisée vers le partenaire officiel",
                    affiliateNotice: "En cliquant sur le lien, vous serez redirigé vers le site du vendeur. Nous pouvons recevoir une commission sans frais supplémentaires pour vous.",
                    specDisclaimer: "Note : Les prix, les images et les spécifications sont indicatifs et mis à jour périodiquement ; ceux affichés sur le site du vendeur au moment du paiement font foi. Les scores d'affinité sont des estimations algorithmiques à des fins illustratives et ne constituent pas une garantie de compatibilité ou un conseil professionnel.",
                    legalNotes: "FindYourLaptop ne vend aucun produit directement et ne traite pas les transactions. Toutes les marques commerciales, logos et marques déposées appartiennent à leurs propriétaires respectifs. Tout litige, problème d'expédition, retour ou réclamation de garantie doit être géré directement avec le service client du vendeur final."
                };
            case 'de':
                return {
                    shippingLabel: "Versand",
                    shippingVal: "Kostenlos",
                    availabilityLabel: "Verfügbarkeit",
                    availabilityVal: "Auf Lager",
                    deliveryLabel: "Lieferung",
                    deliveryVal: "1-3 Werktage",
                    proceedButton: `Weiter zu ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Sichere Weiterleitung zum offiziellen Partner",
                    affiliateNotice: "Durch Klicken auf den Link werden Sie zur Website des Verkäufers weitergeleitet. Wir erhalten möglicherweise eine Partnerprovision, ohne dass Ihnen zusätzliche Kosten entstehen.",
                    specDisclaimer: "Hinweis: Preise, Bilder und technische Daten sind Richtwerte und werden regelmäßig aktualisiert; maßgeblich sind die Angaben auf der Website des Händlers beim Kauf. Die Affinitätswerte sind algorithmische Schätzungen zu Illustrationszwecken und stellen keine Kompatibilitätsgarantie oder Beratung dar.",
                    legalNotes: "FindYourLaptop verkauft keine Produkte direkt und wickelt keine Transaktionen ab. Alle Marken, Logos und eingetragenen Marken sind Eigentum ihrer jeweiligen Inhaber. Reklamationen, Lieferungen, Rücksendungen oder Garantieansprüche müssen direkt mit dem Kundenservice des Händlers geklärt werden."
                };
            default:
                return {
                    shippingLabel: "Shipping",
                    shippingVal: "Free",
                    availabilityLabel: "Availability",
                    availabilityVal: "In stock",
                    deliveryLabel: "Delivery",
                    deliveryVal: "1-3 business days",
                    proceedButton: `Go to ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Secure redirection to official partner",
                    affiliateNotice: "Clicking the link redirects you to the seller's site. We may earn a commission at no extra cost to you.",
                    specDisclaimer: "Note: Prices, images, and specifications are indicative and updated periodically; those shown on the seller's website at checkout are final. Affinity scores are algorithmic estimates for illustrative purposes and do not constitute a compatibility guarantee or professional advice.",
                    legalNotes: "FindYourLaptop does not sell any products directly nor process transactions. All trademarks, logos, and registered trademarks belong to their respective owners. Any disputes, shipping issues, returns, or warranty claims must be resolved directly with the final retailer's customer support."
                };
        }
    };

    const renderSingleStoreLayout = (store: typeof stores[0]) => {
        const trans = getStoreDetailsTranslations();
        return (
            <>
                {/* Mobile Layout - Stays exactly as it was */}
                <div className="flex flex-col items-center md:hidden">
                    {/* Store Branding Logo Frame */}
                    <div className="w-full flex justify-center mb-6 mt-2">
                        <div className="bg-white px-8 py-5 rounded-2xl shadow-sm border border-[#313244]/40 flex items-center justify-center min-h-[84px] min-w-[220px] transition-transform duration-300 hover:scale-[1.03]">
                            {store.logoUrl ? (
                                <img
                                    src={store.logoUrl}
                                    alt={store.name}
                                    className="max-h-12 max-w-[180px] object-contain"
                                />
                            ) : (
                                <span className="text-4xl">🛍️</span>
                            )}
                        </div>
                    </div>

                    {/* Verified Trusted Badge */}
                    {store.trusted && (
                        <div className="flex items-center gap-1.5 bg-[#a6e3a1]/10 border border-[#a6e3a1]/30 text-[#a6e3a1] px-3.5 py-1.5 rounded-full text-xs font-bold mb-6 select-none animate-pulse">
                            <ShieldCheck className="w-4 h-4" />
                            <span>{t('verified')}</span>
                        </div>
                    )}

                    {/* Details Grid */}
                    <div className="w-full grid grid-cols-2 gap-3.5 mb-6">
                        {/* Price Cell */}
                        <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-2xl p-4 flex flex-col justify-center">
                            <span className="text-[10px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1">
                                {t('price')}
                            </span>
                            <span className="text-[#f9e2af] text-2xl font-extrabold">
                                €{store.price.toLocaleString()}
                            </span>
                        </div>

                        {/* Availability Cell */}
                        <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-2xl p-4 flex flex-col justify-center">
                            <span className="text-[10px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#a6e3a1]" />
                                {trans.availabilityLabel}
                            </span>
                            <span className="text-[#a6e3a1] text-sm font-bold">
                                {trans.availabilityVal}
                            </span>
                        </div>

                        {/* Shipping Cell */}
                        <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-2xl p-4 flex flex-col justify-center">
                            <span className="text-[10px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Truck className="w-3.5 h-3.5 text-[#cba6f7]" />
                                {trans.shippingLabel}
                            </span>
                            <span className="text-[#cba6f7] text-sm font-bold">
                                {trans.shippingVal}
                            </span>
                        </div>

                        {/* Delivery Cell */}
                        <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-2xl p-4 flex flex-col justify-center">
                            <span className="text-[10px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-[#89b4fa]" />
                                {trans.deliveryLabel}
                            </span>
                            <span className="text-[#89b4fa] text-sm font-bold">
                                {trans.deliveryVal}
                            </span>
                        </div>
                    </div>

                    {/* Redirect Animation / Security Notice */}
                    <div className="w-full flex items-center justify-center gap-2 text-xs text-[#a6adc8] mb-6 bg-[#313244]/20 py-2.5 px-4 rounded-xl border border-[#313244]/40">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a6e3a1] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#a6e3a1]"></span>
                        </span>
                        <span>{trans.secureRedirect}</span>
                    </div>

                    {/* Main Action Call to Action Button */}
                    <a
                        href={store.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full group"
                    >
                        <button
                            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-extrabold text-base shadow-lg shadow-[#cba6f7]/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer border-0"
                        >
                            <span>{trans.proceedButton}</span>
                            <ExternalLink className="w-5 h-5 text-[#1e1e2e] transition-transform duration-300 group-hover:translate-x-1" />
                        </button>
                    </a>

                    {/* Footnote */}
                    <p className="text-[10px] text-[#585b70] text-center mt-5 leading-normal max-w-sm">
                        {trans.affiliateNotice}
                    </p>
                </div>

                {/* Desktop Layout - Re-designed 2-column view to prevent scrolling and "sidebar" appearance */}
                <div className="hidden md:flex md:flex-row md:gap-6 items-stretch w-full">
                    {/* Left Column: Branding and Price */}
                    <div className="w-[45%] flex flex-col items-center justify-center bg-[#313244]/20 border border-[#313244]/40 rounded-2xl p-5">
                        {/* Store Branding Logo Frame */}
                        <div className="bg-white px-6 py-4 rounded-xl border border-[#313244]/20 flex items-center justify-center min-h-[72px] w-full max-w-[180px] transition-transform duration-300 hover:scale-[1.03] mb-4 shadow-sm">
                            {store.logoUrl ? (
                                <img
                                    src={store.logoUrl}
                                    alt={store.name}
                                    className="max-h-10 max-w-full object-contain"
                                />
                            ) : (
                                <span className="text-3xl">🛍️</span>
                            )}
                        </div>

                        {/* Verified Trusted Badge */}
                        {store.trusted && (
                            <div className="flex items-center gap-1.5 bg-[#a6e3a1]/10 border border-[#a6e3a1]/30 text-[#a6e3a1] px-3 py-1 rounded-full text-[10px] font-bold mb-4 select-none animate-pulse">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>{t('verified')}</span>
                            </div>
                        )}

                        {/* Price Display */}
                        <div className="text-center bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3 w-full max-w-[180px]">
                            <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider block mb-1">
                                {t('price')}
                            </span>
                            <span className="text-[#f9e2af] text-2xl font-extrabold block">
                                €{store.price.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    {/* Right Column: Details & Action */}
                    <div className="w-[55%] flex flex-col justify-between">
                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                            {/* Availability Cell */}
                            <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3.5 flex flex-col justify-center">
                                <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                                    <CheckCircle2 className="w-3 h-3 text-[#a6e3a1]" />
                                    {trans.availabilityLabel}
                                </span>
                                <span className="text-[#a6e3a1] text-xs font-bold truncate">
                                    {trans.availabilityVal}
                                </span>
                            </div>

                            {/* Shipping Cell */}
                            <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3.5 flex flex-col justify-center">
                                <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                                    <Truck className="w-3 h-3 text-[#cba6f7]" />
                                    {trans.shippingLabel}
                                </span>
                                <span className="text-[#cba6f7] text-xs font-bold truncate">
                                    {trans.shippingVal}
                                </span>
                            </div>

                            {/* Delivery Cell */}
                            <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3.5 flex flex-col justify-center col-span-2">
                                <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                                    <Clock className="w-3.5 h-3.5 text-[#89b4fa]" />
                                    {trans.deliveryLabel}
                                </span>
                                <span className="text-[#89b4fa] text-xs font-bold">
                                    {trans.deliveryVal}
                                </span>
                            </div>
                        </div>

                        {/* Redirect Animation / Security Notice */}
                        <div className="w-full flex items-center justify-center gap-2 text-[10px] text-[#a6adc8] mb-4 bg-[#313244]/20 py-2 px-3 rounded-xl border border-[#313244]/40">
                            <span className="relative flex h-1.5 w-1.5 shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a6e3a1] opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#a6e3a1]"></span>
                            </span>
                            <span className="truncate">{trans.secureRedirect}</span>
                        </div>

                        {/* Main Action Call to Action Button */}
                        <a
                            href={store.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full group"
                        >
                            <button
                                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-extrabold text-xs tracking-wider shadow-lg shadow-[#cba6f7]/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-xl flex items-center justify-center gap-1.5 cursor-pointer border-0"
                            >
                                <span>{trans.proceedButton}</span>
                                <ExternalLink className="w-4 h-4 text-[#1e1e2e] transition-transform duration-300 group-hover:translate-x-0.5" />
                            </button>
                        </a>

                        {/* Footnote */}
                        <p className="text-[9px] text-[#585b70] text-center mt-3 leading-normal">
                            {trans.affiliateNotice}
                        </p>
                    </div>
                </div>
            </>
        );
    };

    const renderMultiStoreLayout = () => {
        return (
            <div className="space-y-3 mt-2">
                {stores.map((store, index) => (
                    <div
                        key={index}
                        className="bg-[#313244]/40 hover:bg-[#313244]/70 border border-[#313244] hover:border-[#45475a] rounded-2xl p-4 transition-all duration-300 flex items-center justify-between gap-4 group"
                    >
                        <div className="flex items-center space-x-3.5">
                            {/* Logo */}
                            <div className="bg-white p-2 rounded-xl border border-[#313244]/20 flex items-center justify-center h-11 w-24 shrink-0 shadow-xs">
                                {store.logoUrl ? (
                                    <img
                                        src={store.logoUrl}
                                        alt={store.name}
                                        className="max-h-7 max-w-full object-contain"
                                    />
                                ) : (
                                    <span className="text-xl">🛍️</span>
                                )}
                            </div>
                            
                            <div>
                                <div className="flex items-center space-x-2 mb-0.5">
                                    <h4 className="font-bold text-[#cdd6f4] text-sm">{store.name}</h4>
                                    {store.trusted && (
                                        <span className="bg-[#a6e3a1]/10 text-[#a6e3a1] px-2 py-0.5 rounded-full text-[9px] font-bold border border-[#a6e3a1]/20">
                                            {t('verified')}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-[#a6adc8]">
                                    <span className="flex items-center gap-1">
                                        <Truck className="w-3 h-3 text-[#cba6f7]" />
                                        {store.shipping === "Gratuita" ? "Free" : store.shipping}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-[#89b4fa]" />
                                        {store.deliveryTime || "1-3d"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-3.5 shrink-0">
                            <div className="text-right">
                                <div className="text-lg font-extrabold text-[#f9e2af]">
                                    €{store.price.toLocaleString()}
                                </div>
                            </div>
                            
                            <a
                                href={store.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <button
                                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] hover:from-[#89b4fa] hover:to-[#cba6f7] text-[#1e1e2e] font-bold text-xs flex items-center gap-1.5 transition-all duration-300 hover:scale-[1.02] border-0 cursor-pointer"
                                >
                                    <span>{t('buy')}</span>
                                    <ExternalLink className="w-3.5 h-3.5 text-[#1e1e2e]" />
                                </button>
                            </a>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    const renderStoreModal = () => {
        if (!showStores) return null;
        const isSingle = stores.length === 1;
        const trans = getStoreDetailsTranslations();

        return (
            <div className="fixed inset-0 bg-[#11111b]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all duration-300">
                <div className={`bg-[#1e1e2e]/95 rounded-3xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-[#313244] flex flex-col transform transition-transform animate-[zoomIn_0.2s_ease-out] ${isSingle ? 'max-w-md md:max-w-2xl' : 'max-w-md'}`}>
                    
                    {/* Header */}
                    <div className="sticky top-0 bg-[#1e1e2e]/90 backdrop-blur-sm p-5 border-b border-[#313244]/60 flex justify-between items-center rounded-t-3xl z-10">
                        <div className="flex items-center gap-2">
                            <ShoppingCart className="w-5 h-5 text-[#cba6f7]" />
                            <h3 className="text-lg font-extrabold text-[#cdd6f4] tracking-wide">
                                {isSingle ? t('buy') : t('whereToBuy')}
                            </h3>
                        </div>
                        <button
                            onClick={() => setShowStores(false)}
                            className="p-2 rounded-xl text-[#a6adc8] hover:text-[#f38ba8] hover:bg-[#313244]/50 transition-all duration-200 cursor-pointer border-0 bg-transparent"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-6 flex-1">
                        <p className="text-[#bac2de] mb-6 text-sm leading-relaxed">
                            {t('comparePricesFor')}{" "}
                            <strong className="text-[#cba6f7] block mt-1 text-base font-bold">
                                {laptop.Title}
                            </strong>
                        </p>

                        {isSingle ? (
                            renderSingleStoreLayout(stores[0])
                        ) : (
                            renderMultiStoreLayout()
                        )}

                        {/* Specs & Pricing Disclaimer */}
                        <div className="mt-6 p-3.5 bg-[#f9e2af]/10 border border-[#f9e2af]/20 rounded-2xl flex gap-2.5 items-start">
                            <span className="text-[#f9e2af] text-base leading-none select-none mt-0.5">⚠️</span>
                            <p className="text-[11px] text-[#f9e2af] leading-relaxed font-semibold">
                                {trans.specDisclaimer}
                            </p>
                        </div>

                        {/* General Legal Footnote */}
                        <p className="text-[9px] text-[#585b70] text-center mt-5 leading-normal">
                            {trans.legalNotes}
                        </p>
                    </div>
                </div>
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
                            {modeLabels.tech}
                        </button>
                    </div>

                    {simpleMode ? renderSimpleSpecs() : renderSpecsGrid()}
                </CardContent>
            </Card>
            {renderStoreModal()}
        </div>
    );
};
export default LaptopCard;
