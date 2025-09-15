import React, { useState } from 'react';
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
    value: string;
    bgColor: string;
    iconColor: string;
}

const LaptopCard: React.FC<Props> = ({ laptopGroup }) => {
    const { t } = useLanguage();
    const [showStores, setShowStores] = useState(false);
    // State for selected configuration
    const [selectedIdx, setSelectedIdx] = useState(0);
    const laptop = laptopGroup[selectedIdx] || laptopGroup[0];
    const score = laptop.Score || 0;

    // === FORMATTERS ===
    const formatGPUName = (gpu: string): string => {
        if (!gpu || gpu === "N/D") return "N/D";
        return gpu
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const formatOSName = (os: string): string => {
        if (!os || os === "N/D") return "N/D";
        return os
            .replace(/-/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const formatStorageName = (storage: string): string => {
        if (!storage || storage === "N/D") return "N/D";
        return storage
            .replace('tb', ' TB')
            .replace('ssd', 'SSD')
            .replace('hdd', 'HDD')
            .replace(/-/g, ' ')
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
    // Use Catppuccin Mocha palette for spec cards
    const specs: SpecItem[] = [
        { icon: Cpu, label: "CPU", value: laptop.CPU, bgColor: "bg-[#cba6f7]", iconColor: "text-[#1e1e2e]" }, // Mauve

        { icon: Zap, label: t('ramLabel'), value: laptop.RAM ? `${laptop.RAM} GB` : t('notAvailable'), bgColor: "bg-[#a6e3a1]", iconColor: "text-[#1e1e2e]" }, // Green
        { icon: Monitor, label: t('gpu'), value: formatGPUName(laptop.GPU), bgColor: "bg-[#89b4fa]", iconColor: "text-[#1e1e2e]" }, // Blue
        { icon: HardDrive, label: t('storage'), value: formatStorageName(laptop.Storage), bgColor: "bg-[#f5c2e7]", iconColor: "text-[#1e1e2e]" }, // Pink
        { icon: Monitor, label: t('screen'), value: laptop.ScreenSize != null ? String(laptop.ScreenSize).replace('"', '') : t('notAvailable'), bgColor: "bg-[#89dceb]", iconColor: "text-[#1e1e2e]" }, // Sky
        { icon: Smartphone, label: t('os'), value: formatOSName(laptop.OS), bgColor: "bg-[#94e2d5]", iconColor: "text-[#1e1e2e]" }, // Teal
        { icon: Calendar, label: t('year'), value: laptop.Year && laptop.Year !== 0 ? laptop.Year.toString() : t('notAvailable'), bgColor: "bg-[#f9e2af]", iconColor: "text-[#1e1e2e]" }, // Yellow
        { icon: Building, label: t('brand'), value: laptop.Brand, bgColor: "bg-[#fab387]", iconColor: "text-[#1e1e2e]" }, // Peach
        { icon: Weight, label: t('weight'), value: laptop.ItemWeightKg ? `${laptop.ItemWeightKg} kg` : t('notAvailable'), bgColor: "bg-[#eba0ac]", iconColor: "text-[#1e1e2e]" }, // Maroon
        { icon: Maximize, label: t('resolution'), value: laptop.Resolution || t('notAvailable'), bgColor: "bg-[#b4befe]", iconColor: "text-[#1e1e2e]" }, // Lavender
        { icon: Hand, label: t('touchscreen'), value: laptop.Touchscreen ? t('yes') : t('no'), bgColor: "bg-[#f38ba8]", iconColor: "text-[#1e1e2e]" }, // Red
        { icon: RotateCcw, label: t('convertible'), value: laptop.Convertible ? t('yes') : t('no'), bgColor: "bg-[#f2cdcd]", iconColor: "text-[#1e1e2e]" }, // Flamingo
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
    const renderLaptopImage = () => (
        <div className="flex justify-center items-center bg-white rounded-xl p-4 shadow-sm">
            <a href={laptop.Images} target="_blank" rel="noopener noreferrer">
                <img
                    src={laptop.Images}
                    alt={laptop.Title}
                    className="max-h-32 w-auto object-contain hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                />
            </a>
        </div>
    );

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

    const renderScoreBar = () => (
        <div className="w-full">
            <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-white">{t('affinityScore')}</span>
                <span className="text-xs font-bold text-white">{score}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-700 overflow-hidden">
                <div
                    className={`h-full transition-all duration-500 rounded-full ${getScoreColorClasses(score)}`}
                    style={{ width: `${score}%` }}
                />
            </div>
        </div>
    );

    const renderSpecsGrid = () => {
        // estraggo CPU e GPU
    const cpuSpec = specs.find(spec => spec.label.toLowerCase() === t('processor').toLowerCase() || spec.label.toLowerCase() === t('cpu').toLowerCase());
    const gpuSpec = specs.find(spec => spec.label.toLowerCase() === t('gpu').toLowerCase());
    const otherSpecs = specs.filter(
        spec => spec.label.toLowerCase() !== t('processor').toLowerCase() && spec.label.toLowerCase() !== t('cpu').toLowerCase() && spec.label.toLowerCase() !== t('gpu').toLowerCase()
    );

        // Add key argument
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
                    <div className="text-sm font-medium truncate ml-6 text-[#4c4f69]">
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

    const renderConfigSelector = () => (
        <div className="flex gap-2">
            {laptopGroup.map((_, index) => (
                <Button
                    key={index}
                    onClick={() => setSelectedIdx(index)}
                    className={`flex-1 rounded-lg font-semibold transition-all py-2.5 text-sm shadow-md border-0 ${
                        selectedIdx === index
                            ? "bg-[#cba6f7] text-[#1e1e2e] shadow-inner"
                            : "bg-[#313244] text-[#a6adc8] hover:bg-[#45475a]"
                    }`}
                >
                    {t('configuration')} {index + 1}
                </Button>
            ))}
        </div>
    );

// === MAIN ===
return (
    <>
        <Card className="h-full shadow-lg rounded-2xl overflow-hidden border bg-[#1e1e2e]/80 backdrop-blur-md border-[#313244]">
            <CardContent className="flex flex-col p-6 gap-6">
                {renderLaptopImage()}
                {laptopGroup.length > 1 && renderConfigSelector()}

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
