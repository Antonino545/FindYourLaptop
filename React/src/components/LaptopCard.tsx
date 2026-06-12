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
    Smartphone,
    Calendar,
    Building,
    Maximize,
    Hand,
    RotateCcw,
    ShoppingCart,
    ExternalLink,
    X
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
    icon: React.ComponentType<LucideProps>;
    label: string;
    value: React.ReactNode;
    bgColor: string;
    iconColor: string;
}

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
                                className={`text-[10px] px-1.5 py-0.5 rounded font-bold transition-all duration-300 border active:scale-95 transform cursor-pointer ${
                                    isSelected
                                        ? `bg-[#1e1e2e] ${activeColorClass} border-[#1e1e2e] shadow-md`
                                        : 'bg-transparent text-[#4c4f69] border-[#4c4f69]/30 hover:bg-[#1e1e2e]/20 hover:border-[#4c4f69]/60 hover:text-white'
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



    // === Affinity Bar Color ===
    const getScoreColorClasses = (score: number): string => {
        // Catppuccin Mocha gradient: mauve -> blue -> lavender
        if (score >= 75) return "bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe]";
        if (score >= 50) return "bg-gradient-to-r from-[#fab387] via-[#f9e2af] to-[#f5c2e7]";
        return "bg-gradient-to-r from-[#f38ba8] via-[#eba0ac] to-[#f2cdcd]";
    };

    // === BUTTON COLORS ===
    // Use Catppuccin Mocha palette for all buttons
    const primaryButtonClass = "bg-[#cba6f7] hover:bg-[#b4befe] text-[#1e1e2e] font-bold shadow-md border-0";
    const storeButtonClass = "bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-semibold shadow-md border-0";
    const modalCloseButtonClass = "text-[#1e1e2e] bg-[#f5c2e7] hover:bg-[#cba6f7] rounded-full p-2 transition-colors shadow-md border-0";
    const disabledButtonClass = "bg-[#313244] text-[#a6adc8] cursor-not-allowed border-0";

    // === SPECS ===
    const specs: SpecItem[] = [
        {
            icon: Cpu,
            label: "CPU",
            value: renderSpecChips('CPU', laptop.CPU, (val) => formatCPUName(String(val)), 'text-[#cba6f7]'),
            bgColor: "bg-[#cba6f7]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Zap,
            label: t('ramLabel'),
            value: renderSpecChips('RAM', laptop.RAM, (val) => `${parseFloat(String(val))} GB`, 'text-[#a6e3a1]'),
            bgColor: "bg-[#a6e3a1]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Monitor,
            label: t('gpu'),
            value: renderSpecChips('GPU', laptop.GPU, (val) => formatGPUName(String(val), t('gpuIntegrated')), 'text-[#89b4fa]'),
            bgColor: "bg-[#89b4fa]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: HardDrive,
            label: t('storage'),
            value: renderSpecChips('Storage', laptop.Storage, (val) => formatStorageName(String(val)), 'text-[#f5c2e7]'),
            bgColor: "bg-[#f5c2e7]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Monitor,
            label: t('screen'),
            value: renderSpecChips('ScreenSize', laptop.ScreenSize, (val) => val != null ? String(parseFloat(Number(val).toFixed(1))).replace('"', '') : t('notAvailable'), 'text-[#89dceb]'),
            bgColor: "bg-[#89dceb]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Smartphone,
            label: t('os'),
            value: renderSpecChips('OS', laptop.OS, (val) => formatOSName(String(val)), 'text-[#94e2d5]'),
            bgColor: "bg-[#94e2d5]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Calendar,
            label: t('year'),
            value: renderSpecChips('Year', laptop.Year, (val) => val && val !== 0 ? val.toString() : t('notAvailable'), 'text-[#f9e2af]'),
            bgColor: "bg-[#f9e2af]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Building,
            label: t('brand'),
            value: renderSpecChips('Brand', laptop.Brand, (val) => String(val), 'text-[#fab387]'),
            bgColor: "bg-[#fab387]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Weight,
            label: t('weight'),
            value: renderSpecChips('ItemWeightKg', laptop.ItemWeightKg, (val) => val ? `${parseFloat(Number(val).toFixed(2))} kg` : t('notAvailable'), 'text-[#eba0ac]'),
            bgColor: "bg-[#eba0ac]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Maximize,
            label: t('resolution'),
            value: renderSpecChips('Resolution', laptop.Resolution, (val) => String(val), 'text-[#b4befe]'),
            bgColor: "bg-[#b4befe]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: Hand,
            label: t('touchscreen'),
            value: renderSpecChips('Touchscreen', laptop.Touchscreen, (val) => val ? t('yes') : t('no'), 'text-[#f38ba8]'),
            bgColor: "bg-[#f38ba8]",
            iconColor: "text-[#1e1e2e]"
        },
        {
            icon: RotateCcw,
            label: t('convertible'),
            value: renderSpecChips('Convertible', laptop.Convertible, (val) => val ? t('yes') : t('no'), 'text-[#f2cdcd]'),
            bgColor: "bg-[#f2cdcd]",
            iconColor: "text-[#1e1e2e]"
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
        return (
            <div className="relative flex justify-center items-center bg-white rounded-2xl p-4 shadow-[inset_0_2px_8px_rgba(0,0,0,0.06)] min-h-[144px] transition-all duration-300 hover:shadow-md group">

                <a href={laptop.Affiliate_link || "#"} target="_blank" rel="noopener noreferrer">
                    <img
                        src={laptop.Images}
                        alt={laptop.Title}
                        className="max-h-32 w-auto object-contain transition-all duration-500 ease-out cursor-pointer filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.15)] group-hover:scale-110 group-hover:-rotate-1 group-hover:drop-shadow-[0_8px_16px_rgba(0,0,0,0.25)]"
                        loading="lazy"
                        onLoad={() => setImageLoaded(true)}
                        onError={() => setImageLoaded(true)}
                    />
                </a>
            </div>
        );
    };

    const renderTitleAndPrice = () => (
        <div className="flex flex-col gap-3">
            <h3 className="text-lg font-bold text-[#cdd6f4] truncate leading-tight">
                {laptop.Title}
            </h3>
            <div className="flex gap-2 items-center">
                <span className="text-[#f9e2af] font-bold text-xl">
                    {laptop.Price ? `€${laptop.Price.toLocaleString()}` : t('notAvailable')}
                </span>
                {laptop.Affiliate_link ? (
                    laptop.Store && laptop.Store.toLowerCase() === "google" ? (
                        <a
                            href={laptop.Affiliate_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1"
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
                            className={`flex-1 flex items-center justify-center gap-2 ${primaryButtonClass}`}
                        >
                            <ShoppingCart className="w-4 h-4 text-[#1e1e2e]" />
                            {t('buy')}
                        </Button>
                    )
                ) : (
                    <Button className={`flex-1 ${disabledButtonClass}`} variant="secondary" disabled>
                        {t('notAvailable')}
                    </Button>
                )}
            </div>
        </div>
    );

    const renderScoreBar = () => {
        const roundedScore = parseFloat(Number(score).toFixed(2));
        return (
            <div className="w-full">
                <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold text-white">{t('affinityScore')}</span>
                    <span className="text-xs font-bold text-white">{roundedScore}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-700 overflow-hidden">
                    <div
                        className={`h-full transition-all duration-500 rounded-full ${getScoreColorClasses(score)}`}
                        style={{ width: `${roundedScore}%` }}
                    />
                </div>
            </div>
        );
    };

    const renderSpecsGrid = () => {
        const cpuSpec = specs.find(spec => spec.label.toLowerCase() === t('processor').toLowerCase() || spec.label.toLowerCase() === t('cpu').toLowerCase());
        const gpuSpec = specs.find(spec => spec.label.toLowerCase() === t('gpu').toLowerCase());
        const otherSpecs = specs.filter(
            spec => spec.label.toLowerCase() !== t('processor').toLowerCase() && spec.label.toLowerCase() !== t('cpu').toLowerCase() && spec.label.toLowerCase() !== t('gpu').toLowerCase()
        );

        const renderSpec = (spec: SpecItem, wide = false, key?: string) => {
            if (!spec) return null;
            const IconComponent = spec.icon;
            const isCpu = spec === cpuSpec;
            const isGpu = spec === gpuSpec;

            let ratingBadge = null;
            if (isCpu) {
                const perf = getCpuPerformance(laptop.CPU);
                ratingBadge = (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#1e1e2e]/10 text-[#1e1e2e] border border-[#1e1e2e]/10 shrink-0">
                        {t(perf.labelKey)} ({perf.score}%)
                    </span>
                );
            } else if (isGpu) {
                const perf = getGpuPerformance(laptop.GPU);
                ratingBadge = (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#1e1e2e]/10 text-[#1e1e2e] border border-[#1e1e2e]/10 shrink-0">
                        {t(perf.labelKey)} ({perf.score}%)
                    </span>
                );
            }

            return (
                <div
                    key={key}
                    className={`${spec.bgColor} rounded-xl p-2.5 backdrop-blur-sm ${wide ? "col-span-2" : ""}`}
                >
                    <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <IconComponent className={`w-3.5 h-3.5 ${spec.iconColor} shrink-0`} />
                            <span className="font-bold text-[10px] text-[#1e1e2e]/80 uppercase tracking-wider truncate">
                                {spec.label}
                            </span>
                        </div>
                        {ratingBadge}
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold ml-5 text-[#1e1e2e] whitespace-normal break-words leading-tight">
                        {spec.value || "N/D"}
                    </div>
                </div>
            );
        };

        return (
            <div className="grid grid-cols-2 gap-3">
                {cpuSpec && renderSpec(cpuSpec, true, cpuSpec.label)}
                {gpuSpec && renderSpec(gpuSpec, true, gpuSpec.label)}
                {otherSpecs.map(spec => renderSpec(spec, false, spec.label))}
            </div>
        );
    };

    const renderSimpleSpecs = () => {
        const simpleExplanations = getSimpleSpecExplanations(laptop, language);
        
        const simpleItems = [
            {
                key: 'CPU',
                icon: Cpu,
                bgColor: 'bg-[#cba6f7]/15 border-[#cba6f7]/25',
                iconColor: 'text-[#cba6f7]'
            },
            {
                key: 'RAM',
                icon: Zap,
                bgColor: 'bg-[#a6e3a1]/15 border-[#a6e3a1]/25',
                iconColor: 'text-[#a6e3a1]'
            },
            {
                key: 'GPU',
                icon: Monitor,
                bgColor: 'bg-[#89b4fa]/15 border-[#89b4fa]/25',
                iconColor: 'text-[#89b4fa]'
            },
            {
                key: 'Storage',
                icon: HardDrive,
                bgColor: 'bg-[#f5c2e7]/15 border-[#f5c2e7]/25',
                iconColor: 'text-[#f5c2e7]'
            },
            {
                key: 'Weight',
                icon: Weight,
                bgColor: 'bg-[#eba0ac]/15 border-[#eba0ac]/25',
                iconColor: 'text-[#eba0ac]'
            }
        ];

        return (
            <div className="flex flex-col gap-3">
                {simpleItems.map(item => {
                    const data = simpleExplanations[item.key];
                    if (!data) return null;
                    const IconComponent = item.icon;

                    return (
                        <div
                            key={item.key}
                            className={`flex items-start gap-3 p-3 rounded-xl border ${item.bgColor} backdrop-blur-sm`}
                        >
                            <div className="flex-shrink-0 mt-0.5">
                                <div className="p-1.5 rounded-lg bg-[#1e1e2e]/55 border border-white/5">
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

    const renderStoreModal = () => {
        if (!showStores) return null;
        return (
            <div className="fixed inset-0 bg-[#11111b]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-[#1e1e2e] rounded-2xl max-w-md w-full max-h-[80vh] overflow-y-auto shadow-2xl border border-[#313244]">
                    {/* Header */}
                    <div className="sticky top-0 bg-[#1e1e2e] p-4 border-b border-[#313244] flex justify-between items-center rounded-t-2xl">
                        <h3 className="text-xl font-bold text-[#cdd6f4]">{t('whereToBuy')}</h3>
                        <button
                            onClick={() => setShowStores(false)}
                            className={modalCloseButtonClass}
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-4">
                        <p className="text-[#bac2de] mb-5 text-sm">
                            {t('comparePricesFor')} <strong className="text-[#cdd6f4]">{laptop.Title}</strong>
                        </p>
                        <div className="space-y-3">
                            {stores.map((store, index) => (
                                <div key={index} className="bg-[#313244] rounded-xl p-4 border border-[#45475a] hover:bg-[#45475a] transition-colors">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center space-x-3">
                      <span>
                        {store.logoUrl ? (
                            <img
                                src={store.logoUrl}
                                alt={store.name}
                                style={{ height: 18, width: "auto", verticalAlign: "middle", marginRight: 4 }}
                            />
                        ) : (
                            <span className="text-2xl">🛍️</span>
                        )}
                      </span>
                                            <div>
                                                <div className="flex items-center space-x-2">
                                                    <h4 className="font-bold text-[#cdd6f4]">{store.name}</h4>
                                                    {store.trusted && (
                                                        <div className="bg-[#a6e3a1]/20 text-[#a6e3a1] px-2 py-0.5 rounded-full text-xs font-semibold">
                                                            {t('verified')}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xl font-bold text-[#f9e2af]">
                                                €{store.price.toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <a
                                            href={store.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`px-4 py-2 rounded-lg flex items-center transition-colors text-sm shadow-md border-0 ${storeButtonClass}`}
                                        >
                                            {t('buy')}
                                            <ExternalLink className="w-4 h-4 ml-2 text-[#1e1e2e]" />
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // === MAIN ===
    return (
        <>
            <Card 
                ref={cardRef}
                className={`relative h-full shadow-lg rounded-2xl overflow-hidden border bg-[#1e1e2e]/80 backdrop-blur-md border-[#313244]/80 hover:scale-[1.01] hover:border-[#cba6f7]/40 hover:shadow-2xl hover:shadow-[#cba6f7]/5 transition-all duration-500 transform ${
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
                <CardContent className="flex flex-col pt-14 px-6 pb-6 gap-6">
                    {renderLaptopImage()}

                    {renderTitleAndPrice()}
                    {renderScoreBar()}

                    {/* Simplified Specifications Toggle (Excellent for non-technical parents/grandparents on mobile) */}
                    <div className="flex justify-center p-0.5 rounded-xl bg-[#11111b]/55 border border-[#313244]/50 select-none">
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
        </>
    );
};
export default LaptopCard;
