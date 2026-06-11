import React, { useState, useMemo, useEffect } from 'react';
import type { Laptop } from "../types/Laptop";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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

interface Props {
    laptopGroup: Laptop[];
}

interface SpecItem {
    icon: React.ComponentType<LucideProps>;
    label: string;
    value: React.ReactNode;
    bgColor: string;
    iconColor: string;
}

const LaptopCard: React.FC<Props> = ({ laptopGroup }) => {
    const { t } = useLanguage();
    const [showStores, setShowStores] = useState(false);
    // State for selected configuration
    const [selectedIdx, setSelectedIdx] = useState(0);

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
    const score = (laptop && (laptop as Laptop).Score) ? (laptop as Laptop).Score : 0;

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
                                className={`text-[10px] px-1.5 py-0.5 rounded font-bold transition-all duration-200 border ${
                                    isSelected
                                        ? `bg-[#1e1e2e] ${activeColorClass} border-[#1e1e2e] shadow-sm`
                                        : 'bg-transparent text-[#4c4f69] border-[#4c4f69]/30 hover:bg-[#1e1e2e]/10 hover:border-[#4c4f69]/50'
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

    // === FORMATTERS ===
    const formatCPUName = (cpu: string): string => {
        if (!cpu || cpu === "N/D" || cpu === "unknown") return "N/D";
        let s = cpu.toLowerCase().trim();

        // Check Intel Core Ultra (iu3-165h, etc.)
        let m = s.match(/^iu([3579])-?(\w+)$/);
        if (m) {
            return `Intel Core Ultra ${m[1]} ${m[2].toUpperCase()}`;
        }
        m = s.match(/^iu([3579])$/);
        if (m) {
            return `Intel Core Ultra ${m[1]}`;
        }

        // Check Intel Core (i3-12700h, etc.)
        m = s.match(/^i([3579])-?(\w+)$/);
        if (m) {
            return `Intel Core i${m[1]}-${m[2].toUpperCase()}`;
        }
        m = s.match(/^i([3579])$/);
        if (m) {
            return `Intel Core i${m[1]}`;
        }

        // Check AMD Ryzen (r5-3500u, r7-5800x, etc.)
        m = s.match(/^r([3579])-?(\w+)$/);
        if (m) {
            return `AMD Ryzen ${m[1]} ${m[2].toUpperCase()}`;
        }
        m = s.match(/^r([3579])$/);
        if (m) {
            return `AMD Ryzen ${m[1]}`;
        }

        // Check Apple M (apple-m2-pro, apple-m1)
        m = s.match(/^apple-m(\d+)(?:-(pro|max|ultra))?$/);
        if (m) {
            let suffix = m[2] ? " " + m[2].charAt(0).toUpperCase() + m[2].slice(1) : "";
            return `Apple M${m[1]}${suffix}`;
        }

        // Check Intel Xeon
        m = s.match(/^xeon-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `Intel Xeon${model}`;
        }

        // Check Intel Celeron
        m = s.match(/^celeron-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `Intel Celeron${model}`;
        }

        // Check Intel Pentium
        m = s.match(/^pentium-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `Intel Pentium${model}`;
        }

        // Check AMD Athlon
        m = s.match(/^athlon-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `AMD Athlon${model}`;
        }

        if (s.includes('snapdragon')) {
            return s.split('-').map(word => {
                if (word === 'gen' || word === 'snapdragon') return word.charAt(0).toUpperCase() + word.slice(1);
                return word.toUpperCase();
            }).join(' ').replace('Snapdragon', 'Qualcomm Snapdragon');
        }

        return cpu
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const formatGPUName = (gpu: string): string => {
        if (!gpu || gpu === "N/D" || gpu === "unknown") return "N/D";
        if (gpu.toLowerCase() === "integrated") return t('gpuIntegrated') || "Integrated";

        let s = gpu.toLowerCase().trim();
        if (s.startsWith("nvidia-")) s = s.substring(7);
        if (s.startsWith("geforce-")) s = s.substring(8);
        
        let name = s.replace(/-/g, " ").toUpperCase();
        if (name.includes("RTX") || name.includes("GTX") || name.includes("MX") || name.includes("QUADRO") || name.startsWith("GT ")) {
            if (!name.startsWith("GEFORCE")) {
                name = "GeForce " + name;
            }
            name = "NVIDIA " + name;
        } else if (name.includes("RADEON") || name.startsWith("RX") || name.startsWith("VEGA")) {
            name = "AMD " + name;
        } else if (name.includes("ARC")) {
            name = "Intel " + name;
        }

        return name
            .split(' ')
            .map(word => {
                if (/^\d+[a-zA-Z]*$/.test(word)) return word;
                const upper = word.toUpperCase();
                if (["NVIDIA", "AMD", "INTEL", "RTX", "GTX", "MX", "RX", "SSD", "HDD"].includes(upper)) {
                    return upper;
                }
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            })
            .join(' ');
    };

    const formatOSName = (os: string): string => {
        if (!os || os === "N/D") return "N/D";
        let s = os.toLowerCase().trim();
        if (s === "windows-10") return "Windows 10";
        if (s === "windows-11") return "Windows 11";
        if (s === "windows-10-pro" || s === "windows-10pro") return "Windows 10 Pro";
        if (s === "windows-11-pro" || s === "windows-11pro") return "Windows 11 Pro";
        if (s === "mac-os" || s === "macos") return "macOS";
        if (s === "chrome-os" || s === "chromeos") return "ChromeOS";
        
        return s
            .replace(/-/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const formatStorageName = (storage: string): string => {
        if (!storage || storage === "N/D") return "N/D";
        let clean = storage.toLowerCase().trim();
        clean = clean
            .replace(/(\d+)\s*gb/g, '$1 GB')
            .replace(/(\d+)\s*tb/g, '$1 TB')
            .replace(/ssd/g, 'SSD')
            .replace(/hdd/g, 'HDD')
            .replace(/\+/g, ' + ')
            .replace(/-/g, ' ');
        return clean
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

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
            value: renderSpecChips('GPU', laptop.GPU, (val) => formatGPUName(String(val)), 'text-[#89b4fa]'),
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

    const getBrandLogo = (brandName: string): string => {
        const brand = brandName?.toLowerCase() || "";
        const logoMap: Record<string, string> = {
            apple: "https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg",
            asus: "https://upload.wikimedia.org/wikipedia/commons/d/de/Asus_Logo.svg",
            acer: "https://upload.wikimedia.org/wikipedia/commons/a/ad/Acer_Logo.svg",
            hp: "https://upload.wikimedia.org/wikipedia/commons/a/ad/HP_logo_2012.svg",
            lenovo: "https://upload.wikimedia.org/wikipedia/commons/b/b8/Lenovo_logo_2015.svg",
            msi: "https://upload.wikimedia.org/wikipedia/commons/b/b8/MSI_Dragon_Logo.svg",
            dell: "https://upload.wikimedia.org/wikipedia/commons/1/18/Dell_logo_2016.svg",
            samsung: "https://upload.wikimedia.org/wikipedia/commons/2/24/Samsung_Logo.svg",
            lg: "https://upload.wikimedia.org/wikipedia/commons/b/bf/LG_logo_%282015%29.svg",
            microsoft: "https://upload.wikimedia.org/wikipedia/commons/9/96/Microsoft_logo_%282012%29.svg",
            razer: "https://upload.wikimedia.org/wikipedia/commons/4/40/Razer_snake_logo.svg",
            gigabyte: "https://upload.wikimedia.org/wikipedia/commons/0/05/Gigabyte_Technology_logo.svg"
        };
        return logoMap[brand] || "";
    };

    // === RENDERS ===
    const renderLaptopImage = () => {
        const brandLogo = getBrandLogo(laptop.Brand);
        return (
            <div className="relative flex justify-center items-center bg-white rounded-xl p-4 shadow-sm min-h-[144px]">
                {brandLogo && (
                    <img
                        src={brandLogo}
                        alt={`${laptop.Brand} logo`}
                        className="absolute top-3 left-3 h-4 w-auto opacity-75 object-contain"
                    />
                )}
                <a href={laptop.Affiliate_link || "#"} target="_blank" rel="noopener noreferrer">
                    <img
                        src={laptop.Images}
                        alt={laptop.Title}
                        className="max-h-32 w-auto object-contain hover:scale-105 transition-transform duration-200 cursor-pointer"
                        loading="lazy"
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
                    <Button
                        onClick={() => setShowStores(true)}
                        size="sm"
                        className={`flex-1 flex items-center justify-center gap-2 ${primaryButtonClass}`}
                    >
                        <ShoppingCart className="w-4 h-4 text-[#1e1e2e]" />
                        {t('buy')}
                    </Button>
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
            return (
                <div
                    key={key}
                    className={`${spec.bgColor} rounded-lg p-3 backdrop-blur-sm ${wide ? "col-span-2" : ""}`}
                >
                    <div className="flex items-center gap-2 mb-1">
                        <div className="p-1">
                            <IconComponent className={`w-4 h-4 ${spec.iconColor}`} />
                        </div>
                        <span className="font-semibold text-xs text-[#4c4f69]">
                            {spec.label}</span>
                    </div>
                    <div className={`text-sm font-medium ml-6 text-[#4c4f69] ${typeof spec.value === 'string' ? 'truncate' : ''}`}>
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
                        <p className="text-[#bac2de] mb-4 text-sm">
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
            <Card className="h-full shadow-lg rounded-2xl overflow-hidden border bg-[#1e1e2e]/80 backdrop-blur-md border-[#313244]">
                <CardContent className="flex flex-col p-6 gap-6">
                    {renderLaptopImage()}

                    {renderTitleAndPrice()}
                    {renderScoreBar()}
                    {renderSpecsGrid()}
                </CardContent>
            </Card>
            {renderStoreModal()}
        </>
    );
};
export default LaptopCard;
