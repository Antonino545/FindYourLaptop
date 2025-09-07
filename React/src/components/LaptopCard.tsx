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

interface Props {
    laptop: Laptop;
}



interface SpecItem {
    icon: React.ComponentType<LucideProps>;
    label: string;
    value: string;
    bgColor: string;
    iconColor: string;
}

const LaptopCard: React.FC<Props> = ({ laptop }) => {
    const [showStores, setShowStores] = useState(false);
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

    const getScoreColorClasses = (score: number): string => {
        if (score >= 75) return "bg-gradient-to-r from-cyan-400 to-lime-400";
        if (score >= 50) return "bg-gradient-to-r from-yellow-400 to-orange-400";
        return "bg-gradient-to-r from-red-400 to-pink-500";
    };

    // === SPECS ===
    const specs: SpecItem[] = [
        { icon: Cpu, label: "CPU", value: laptop.CPU, bgColor: "bg-cyan-500/30", iconColor: "text-cyan-300" },
        { icon: Zap, label: "RAM", value: laptop.RAM ? `${laptop.RAM} GB` : "N/D", bgColor: "bg-lime-500/30", iconColor: "text-lime-300" },
        { icon: Monitor, label: "GPU", value: formatGPUName(laptop.GPU), bgColor: "bg-yellow-500/30", iconColor: "text-yellow-300" },
        { icon: HardDrive, label: "Storage", value: formatStorageName(laptop.Storage), bgColor: "bg-orange-500/30", iconColor: "text-orange-300" },
        { icon: Monitor, label: "Screen", value: laptop.ScreenSize != null ? String(laptop.ScreenSize).replace('"', '') : "N/D", bgColor: "bg-cyan-500/30", iconColor: "text-cyan-300" },
        { icon: Smartphone, label: "OS", value: formatOSName(laptop.OS), bgColor: "bg-lime-500/30", iconColor: "text-lime-300" },
        { icon: Calendar, label: "Year", value: laptop.Year && laptop.Year !== 0 ? laptop.Year.toString() : "N/D", bgColor: "bg-yellow-500/30", iconColor: "text-yellow-300" },
        { icon: Building, label: "Brand", value: laptop.Brand, bgColor: "bg-orange-500/30", iconColor: "text-orange-300" },
        { icon: Weight, label: "Weight", value: laptop.ItemWeightKg ? `${laptop.ItemWeightKg} kg` : "N/D", bgColor: "bg-cyan-500/30", iconColor: "text-cyan-300" },
        { icon: Maximize, label: "Resolution", value: laptop.Resolution || "N/D", bgColor: "bg-lime-500/30", iconColor: "text-lime-300" },
        { icon: Hand, label: "Touchscreen", value: laptop.Touchscreen ? "Yes" : "No", bgColor: "bg-yellow-500/30", iconColor: "text-yellow-300" },
        { icon: RotateCcw, label: "Convertible", value: laptop.Convertible ? "Yes" : "No", bgColor: "bg-orange-500/30", iconColor: "text-orange-300" },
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
            <h3 className="text-lg font-bold text-white truncate leading-tight">
                {laptop.Title}
            </h3>
            <div className="flex gap-2 items-center">
        <span className="text-lime-400 font-bold text-xl">
          {laptop.Price ? `€${laptop.Price.toLocaleString()}` : "N/D"}
        </span>
                {laptop.Affiliate_link ? (
                    <Button
                        onClick={() => setShowStores(true)}
                        size="sm"
                        className="flex-1 flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white transition-all duration-200"
                    >
                        <ShoppingCart className="w-4 h-4" />
                        Acquista
                    </Button>
                ) : (
                    <Button className="flex-1" variant="secondary" disabled>
                        Non Disponibile
                    </Button>
                )}
            </div>
        </div>
    );

    const renderScoreBar = () => (
        <div className="w-full">
            <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-white">Affinity Score</span>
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
        const cpuSpec = specs.find(spec => spec.label === "CPU");
        const gpuSpec = specs.find(spec => spec.label === "GPU");
        const otherSpecs = specs.filter(
            spec => spec.label !== "CPU" && spec.label !== "GPU"
        );

        const renderSpec = (spec: SpecItem, wide = false) => {
            if (!spec) return null;
            const IconComponent = spec.icon;
            return (
                <div
                    className={`${spec.bgColor} rounded-lg p-3 backdrop-blur-sm ${
                        wide ? "col-span-2" : ""
                    }`}
                >
                    <div className="flex items-center gap-2 mb-1">
                        <div className="p-1">
                            <IconComponent className={`w-4 h-4 ${spec.iconColor}`} />
                        </div>
                        <span className="font-semibold text-xs text-white">{spec.label}</span>
                    </div>
                    <div className="text-sm text-white font-medium truncate ml-6">
                        {spec.value || "N/D"}
                    </div>
                </div>
            );
        };

        return (
            <div className="grid grid-cols-2 gap-3">
                {cpuSpec && renderSpec(cpuSpec, true)}
                {gpuSpec && renderSpec(gpuSpec, true)}
                {otherSpecs.map(spec => renderSpec(spec))}
            </div>
        );
    };

    const renderStoreModal = () => {
        if (!showStores) return null;
        return (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 rounded-2xl max-w-md w-full max-h-[80vh] overflow-y-auto shadow-2xl border border-slate-700">
                    {/* Header */}
                    <div className="sticky top-0 bg-slate-900 p-4 border-b border-slate-700 flex justify-between items-center rounded-t-2xl">
                        <h3 className="text-xl font-bold text-white">Dove acquistare</h3>
                        <button
                            onClick={() => setShowStores(false)}
                            className="text-gray-400 hover:text-gray-200 transition-colors p-1"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-4">
                        <p className="text-gray-300 mb-4 text-sm">
                            Confronta prezzi per <strong className="text-white">{laptop.Title}</strong>
                        </p>
                        <div className="space-y-3">
                            {stores.map((store, index) => (
                                <div key={index} className="bg-slate-800 rounded-xl p-4 border border-slate-700 hover:bg-slate-700 transition-colors">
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
                                                    <h4 className="font-bold text-white">{store.name}</h4>
                                                    {store.trusted && (
                                                        <div className="bg-green-500/20 text-green-300 px-2 py-0.5 rounded-full text-xs font-semibold">
                                                            Verificato
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xl font-bold text-lime-400">
                                                €{store.price.toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <a
                                            href={store.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center transition-colors text-sm"
                                        >
                                            Vai al negozio
                                            <ExternalLink className="w-4 h-4 ml-2" />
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
            <Card className="h-full shadow-lg rounded-2xl overflow-hidden border bg-white/10 backdrop-blur-md border-white/20">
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
