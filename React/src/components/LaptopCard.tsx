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

interface Props {
    laptop: Laptop;
}

interface StoreInfo {
    name: string;
    price: number;
    url: string;
    alt: string;
    shipping: string;
    availability: string;
    deliveryTime: string;
    trusted: boolean;
}

interface SpecItem {
    icon: React.ComponentType<any>;
    label: string;
    value: string;
    bgColor: string;
    iconColor: string;
}

const LaptopCard: React.FC<Props> = ({ laptop }) => {
    const [showStores, setShowStores] = useState(false);
    const score = laptop.Score || 0;

    // === UTILITY FUNCTIONS ===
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
        if (score >= 75) return "bg-gradient-to-r from-green-400 to-green-500";
        if (score >= 50) return "bg-gradient-to-r from-yellow-400 to-yellow-500";
        return "bg-gradient-to-r from-red-400 to-red-500";
    };

    // === DATA PREPARATION ===
    const specs: SpecItem[] = [
        {
            icon: Cpu,
            label: "CPU",
            value: laptop.CPU,
            bgColor: "bg-blue-500/20",
            iconColor: "text-blue-400"
        },
        {
            icon: Zap,
            label: "RAM",
            value: laptop.RAM ? `${laptop.RAM} GB` : "N/D",
            bgColor: "bg-purple-500/20",
            iconColor: "text-purple-400"
        },
        {
            icon: Monitor,
            label: "GPU",
            value: formatGPUName(laptop.GPU),
            bgColor: "bg-green-500/20",
            iconColor: "text-green-400"
        },
        {
            icon: HardDrive,
            label: "Storage",
            value: formatStorageName(laptop.Storage),
            bgColor: "bg-orange-500/20",
            iconColor: "text-orange-400"
        },
        {
            icon: Monitor,
            label: "Screen",
            value: laptop.ScreenSize != null ? String(laptop.ScreenSize).replace('"', '') : "N/D",
            bgColor: "bg-cyan-500/20",
            iconColor: "text-cyan-400"
        },
        {
            icon: Smartphone,
            label: "OS",
            value: formatOSName(laptop.OS),
            bgColor: "bg-indigo-500/20",
            iconColor: "text-indigo-400"
        },
        {
            icon: Calendar,
            label: "Year",
            value: laptop.Year && laptop.Year !== 0 ? laptop.Year.toString() : "N/D",
            bgColor: "bg-yellow-500/20",
            iconColor: "text-yellow-400"
        },
        {
            icon: Building,
            label: "Brand",
            value: laptop.Brand,
            bgColor: "bg-red-500/20",
            iconColor: "text-red-400"
        },
        {
            icon: Weight,
            label: "Weight",
            value: laptop.ItemWeightKg ? `${laptop.ItemWeightKg} kg` : "N/D",
            bgColor: "bg-gray-500/20",
            iconColor: "text-gray-400"
        },
        {
            icon: Maximize,
            label: "Resolution",
            value: laptop.Resolution || "N/D",
            bgColor: "bg-pink-500/20",
            iconColor: "text-pink-400"
        },
        {
            icon: Hand,
            label: "Touchscreen",
            value: laptop.Touchscreen ? "Yes" : "No",
            bgColor: "bg-teal-500/20",
            iconColor: "text-teal-400"
        },
        {
            icon: RotateCcw,
            label: "Convertible",
            value: laptop.Convertible ? "Yes" : "No",
            bgColor: "bg-violet-500/20",
            iconColor: "text-violet-400"
        },
    ];

    const stores: StoreInfo[] = [
        {
            name: laptop.Store || "Store principale",
            price: laptop.Price || 0,
            url: laptop.Affiliate_link || "#",
            ...getStoreLogo(laptop.Store || ""),
            shipping: "Gratuita",
            availability: "Disponibile",
            deliveryTime: "2-3 giorni",
            trusted: true
        },
    ].filter(store => store.price > 0);

    // === STYLE CONSTANTS ===
    const cardStyle = {
        background: "rgba(120, 140, 255, 0.35)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        minHeight: "420px",
        minWidth: "340px",
        maxWidth: "420px",
        borderColor: "rgba(120, 140, 255, 0.35)"
    };

    // === RENDER COMPONENTS ===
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
            <h3 className="text-lg font-bold text-slate-800 line-clamp-2 leading-tight">
                {laptop.Title}
            </h3>
            <div className="flex gap-2 items-center">
                <span className="text-green-600 font-bold text-xl">
                    {laptop.Price ? `€${laptop.Price.toLocaleString()}` : "N/D"}
                </span>
                {laptop.Affiliate_link ? (
                    <Button
                        onClick={() => setShowStores(true)}
                        size="sm"
                        className="flex-1 flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white transition-all duration-200"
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
                <span className="text-xs font-semibold text-slate-600">Affinity Score</span>
                <span className="text-xs font-bold text-slate-700">{score}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                <div
                    className={`h-full transition-all duration-500 rounded-full ${getScoreColorClasses(score)}`}
                    style={{ width: `${score}%` }}
                />
            </div>
        </div>
    );

    const renderSpecsGrid = () => (
        <div className="grid grid-cols-2 gap-3">
            {specs.map((spec, idx) => {
                const IconComponent = spec.icon;
                return (
                    <div key={idx} className={`${spec.bgColor} rounded-lg p-3 backdrop-blur-sm`}>
                        <div className="flex items-center gap-2 mb-1">
                            <div className="p-1">
                                <IconComponent className={`w-4 h-4 ${spec.iconColor}`} />
                            </div>
                            <span className="font-semibold text-xs text-gray-700">
                                {spec.label}
                            </span>
                        </div>
                        <div className="text-sm text-gray-800 font-medium truncate ml-6">
                            {spec.value || "N/D"}
                        </div>
                    </div>
                );
            })}
        </div>
    );

    const renderStoreModal = () => {
        if (!showStores) return null;

        return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-md w-full max-h-[80vh] overflow-y-auto shadow-2xl">
                    {/* Modal Header */}
                    <div className="sticky top-0 bg-white p-4 border-b border-gray-200 flex justify-between items-center rounded-t-2xl">
                        <h3 className="text-xl font-bold text-gray-800">Dove acquistare</h3>
                        <button
                            onClick={() => setShowStores(false)}
                            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Modal Content */}
                    <div className="p-4">
                        <p className="text-gray-600 mb-4 text-sm">
                            Confronta prezzi per <strong className="text-gray-800">{laptop.Title}</strong>
                        </p>

                        <div className="space-y-3">
                            {stores.map((store, index) => (
                                <div key={index} className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:bg-gray-100 transition-colors">
                                    <div className="flex items-center justify-between mb-3">
                                        {/* Store Info */}
                                        <div className="flex items-center space-x-3">
                                            <span>
                                                {store.url ? (
                                                    <img
                                                        src={store.url}
                                                        alt={store.alt}
                                                        style={{
                                                            height: 18,
                                                            width: "auto",
                                                            verticalAlign: "middle",
                                                            marginRight: 4
                                                        }}
                                                    />
                                                ) : (
                                                    <span className="text-2xl">🛍️</span>
                                                )}
                                            </span>
                                            <div>
                                                <div className="flex items-center space-x-2">
                                                    <h4 className="font-bold text-gray-800">{store.name}</h4>
                                                    {store.trusted && (
                                                        <div className="bg-green-100 text-green-600 px-2 py-0.5 rounded-full text-xs font-semibold">
                                                            Verificato
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Price */}
                                        <div className="text-right">
                                            <div className="text-xl font-bold text-gray-800">
                                                €{store.price.toLocaleString()}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Button */}
                                    <div className="flex justify-end">
                                        <a
                                            href={laptop.Affiliate_link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center transition-colors text-sm"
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

    // === MAIN RENDER ===
    return (
        <>
            <Card
                className="h-full shadow-lg rounded-2xl overflow-hidden border"
                style={cardStyle}
            >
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