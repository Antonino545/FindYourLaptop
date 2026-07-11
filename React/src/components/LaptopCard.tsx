import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { Laptop } from "../types/Laptop";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCPUName, formatGPUName, formatOSName, formatStorageName } from '../utils/formatters';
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
    ExternalLink
} from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import { useLanguage } from "@/context/LanguageContext.tsx";
import { StoreModal } from './StoreModal';
import { MatchExplanation } from './LaptopCard/MatchExplanation';
import { LaptopImage } from './LaptopCard/LaptopImage';
import { SpecsGrid } from './LaptopCard/SpecsGrid';

interface Props {
    laptop: Laptop;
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

const getScoreBadgeClasses = (scoreNum: number): string => {
    if (scoreNum >= 75) return "bg-background/85 text-[#10b981] border-[#10b981]/30 hover:border-[#10b981]/55 transition-colors";
    if (scoreNum >= 50) return "bg-background/85 text-[#f59e0b] border-[#f59e0b]/30 hover:border-[#f59e0b]/55 transition-colors";
    return "bg-background/85 text-[#ef4444] border-[#ef4444]/30 hover:border-[#ef4444]/55 transition-colors";
};

const LaptopCard: React.FC<Props> = ({ laptop, comparisonList, onToggleCompare, activeTags = [] }) => {
    const { t, language } = useLanguage();
    const [showAllSpecs, setShowAllSpecs] = useState(false);
    const [showStores, setShowStores] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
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

    const toggleLabel = useMemo(() => {
        if (showAllSpecs) {
            if (language === 'it') return 'Mostra meno';
            if (language === 'es') return 'Mostrar menos';
            if (language === 'fr') return 'Montrer moins';
            if (language === 'de') return 'Weniger anzeigen';
            return 'Show less';
        } else {
            if (language === 'it') return 'Mostra tutte le specifiche';
            if (language === 'es') return 'Mostrar tutte le specifiche';
            if (language === 'fr') return 'Montrer toutes les spécifications';
            if (language === 'de') return 'Alle Spezifikationen anzeigen';
            return 'Show all specs';
        }
    }, [showAllSpecs, language]);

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

    const score = (laptop && laptop.Score) ? laptop.Score : 0;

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

    // === BUTTON COLORS ===
    const primaryButtonClass = "bg-gradient-to-r from-primary to-primary/80 hover:brightness-110 text-background font-extrabold shadow-md hover:shadow-[0_0_15px_rgba(203,166,247,0.5)] transition-all duration-300 transform hover:scale-105 border-0";
    const disabledButtonClass = "bg-border text-muted-foreground cursor-not-allowed border-0";

    // === SPECS ===
    const specs: SpecItem[] = [
        {
            key: 'CPU',
            icon: Cpu,
            label: "CPU",
            value: formatCPUName(laptop.CPU),
            iconColor: "text-primary"
        },
        {
            key: 'RAM',
            icon: Zap,
            label: t('ramLabel'),
            value: laptop.RAM ? `${parseFloat(String(laptop.RAM))} GB` : t('notAvailable'),
            iconColor: "text-[#10b981]"
        },
        {
            key: 'GPU',
            icon: Cpu,
            label: t('gpu'),
            value: formatGPUName(laptop.GPU, t('gpuIntegrated')),
            iconColor: "text-[#3b82f6]"
        },
        {
            key: 'Storage',
            icon: HardDrive,
            label: t('storage'),
            value: formatStorageName(laptop.Storage),
            iconColor: "text-[#ec4899]"
        },
        {
            key: 'ScreenSize',
            icon: Monitor,
            label: t('screen'),
            value: laptop.ScreenSize != null ? String(parseFloat(Number(laptop.ScreenSize).toFixed(1))).replace('"', '') : t('notAvailable'),
            iconColor: "text-[#0ea5e9]"
        },
        {
            key: 'OS',
            icon: LaptopIcon,
            label: t('os'),
            value: formatOSName(laptop.OS),
            iconColor: "text-[#14b8a6]"
        },
        {
            key: 'Year',
            icon: Calendar,
            label: t('year'),
            value: laptop.Year && laptop.Year !== 0 ? laptop.Year.toString() : t('notAvailable'),
            iconColor: "text-[#f59e0b]"
        },
        {
            key: 'Brand',
            icon: Tag,
            label: t('brand'),
            value: String(laptop.Brand),
            iconColor: "text-[#f97316]"
        },
        {
            key: 'ItemWeightKg',
            icon: Weight,
            label: t('weight'),
            value: laptop.ItemWeightKg ? `${parseFloat(Number(laptop.ItemWeightKg).toFixed(2))} kg` : t('notAvailable'),
            iconColor: "text-[#e11d48]"
        },
        {
            key: 'Resolution',
            icon: Maximize,
            label: t('resolution'),
            value: laptop.Resolution ? String(laptop.Resolution) : t('notAvailable'),
            iconColor: "text-primary"
        },
        {
            key: 'Touchscreen',
            icon: Hand,
            label: t('touchscreen'),
            value: laptop.Touchscreen ? t('yes') : t('no'),
            iconColor: "text-[#ef4444]"
        },
        {
            key: 'Convertible',
            icon: RotateCcw,
            label: t('convertible'),
            value: laptop.Convertible ? t('yes') : t('no'),
            iconColor: "text-[#fb7185]"
        },
    ];

    const renderTitle = () => {
        return (
            <div className="flex flex-col justify-between min-h-[64px]">
                <h3 className="text-base font-bold text-foreground leading-snug">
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
                            <span className="text-muted-foreground line-through text-sm">
                                €{laptop.OldPrice!.toLocaleString()}
                            </span>
                            <span className="bg-[#ef4444]/20 text-[#ef4444] text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-[#ef4444]/40">
                                -{discountPct}%
                            </span>
                        </div>
                    )}
                    <span className="text-[#f59e0b] font-extrabold text-xl">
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
                                <ExternalLink className="w-4 h-4 text-background" />
                                {t('searchGoogle')}
                            </Button>
                        </a>
                    ) : (
                        <Button
                            onClick={() => setShowStores(true)}
                            size="sm"
                            className={`flex-1 max-w-[160px] flex items-center justify-center gap-2 ${primaryButtonClass}`}
                        >
                            <ShoppingCart className="w-4 h-4 text-background" />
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

    return (
        <div className="h-full">
            <Card 
                ref={cardRef}
                className={`group relative flex flex-col h-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-2xl overflow-hidden border bg-background/70 backdrop-blur-xl border-primary/20 hover-glow transition-all duration-500 transform hover:-translate-y-1 ${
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
                            ? 'bg-primary text-background border-primary shadow-md'
                            : 'bg-border/85 backdrop-blur-sm text-foreground border-input hover:border-primary hover:text-primary hover:bg-border'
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
                <CardContent className="flex flex-col flex-1 pt-14 px-4 pb-4 gap-3.5 sm:px-6 sm:pb-6 sm:gap-5">
                    <LaptopImage
                        laptop={laptop}
                        score={score}
                        imageLoaded={imageLoaded}
                        setImageLoaded={setImageLoaded}
                        affinityScoreLabel={t('affinityScore')}
                        seeWhyItMatchesLabel={seeWhyItMatchesLabel}
                        scoreBadgeClasses={getScoreBadgeClasses(score)}
                    />

                    {renderTitle()}
                    {renderPriceAndActionRow()}
                    <MatchExplanation laptop={laptop} language={language} />

                    <SpecsGrid
                        specs={specs}
                        laptop={laptop}
                        showAllSpecs={showAllSpecs}
                        setShowAllSpecs={setShowAllSpecs}
                        elevatedSpecKeys={elevatedSpecKeys}
                        activeTags={activeTags}
                        t={t}
                        mostRelevantLabel={mostRelevantLabel}
                        gamingWarningLabel={gamingWarningLabel}
                        toggleLabel={toggleLabel}
                    />
                </CardContent>
            </Card>
            <StoreModal isOpen={showStores} onClose={() => setShowStores(false)} laptop={laptop} />
        </div>
    );
};

export default LaptopCard;
