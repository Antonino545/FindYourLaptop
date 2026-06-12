import React, { useState, useEffect } from 'react';
import { useLanguage } from "@/context/LanguageContext.tsx";

const SkeletonCard: React.FC = () => {
    return (
        <div className="relative h-full shadow-lg rounded-2xl overflow-hidden border bg-[#1e1e2e]/45 border-[#313244]/60 p-6 flex flex-col gap-6 animate-pulse select-none">
            {/* Top comparison button skeleton */}
            <div className="absolute top-4 right-4 w-24 h-6 rounded-full bg-[#313244]/50" />
            
            {/* Image area skeleton */}
            <div className="w-full h-36 rounded-2xl bg-[#313244]/30" />
            
            {/* Title and Price skeletons */}
            <div className="flex flex-col gap-3">
                <div className="w-3/4 h-5 rounded-lg bg-[#313244]/50" />
                <div className="w-1/3 h-6 rounded-lg bg-[#313244]/40" />
            </div>
            
            {/* Score bar skeleton */}
            <div className="w-full space-y-2">
                <div className="flex justify-between w-full">
                    <div className="w-20 h-3 rounded bg-[#313244]/40" />
                    <div className="w-8 h-3 rounded bg-[#313244]/40" />
                </div>
                <div className="w-full h-3 rounded-full bg-[#313244]/30" />
            </div>
            
            {/* Mode switch skeleton */}
            <div className="w-full h-8 rounded-xl bg-[#313244]/20 border border-[#313244]/40" />
            
            {/* Specs grid skeleton */}
            <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 h-14 rounded-xl bg-[#313244]/20" />
                <div className="col-span-2 h-14 rounded-xl bg-[#313244]/20" />
                <div className="h-10 rounded-xl bg-[#313244]/20" />
                <div className="h-10 rounded-xl bg-[#313244]/20" />
            </div>
        </div>
    );
};

const LoadingSpinner: React.FC = () => {
    const { language } = useLanguage();
    const [stepIndex, setStepIndex] = useState(0);

    const steps = [
        { emoji: '🤖', text: language === 'it' ? "L'IA sta scansionando il database..." : "AI is scanning specs database..." },
        { emoji: '📊', text: language === 'it' ? "Confronto dei risultati con il budget..." : "Matching results to your budget limit..." },
        { emoji: '✨', text: language === 'it' ? "Ordinamento per rapporto qualità-prezzo..." : "Sorting best values..." }
    ];

    useEffect(() => {
        const timer = setInterval(() => {
            setStepIndex(prev => (prev + 1) % steps.length);
        }, 1500);
        return () => clearInterval(timer);
    }, [steps.length]);

    return (
        <div className="flex flex-col items-center w-full py-8 max-w-7xl mx-auto select-none animate-in fade-in duration-500">
            {/* Dynamic text transition box */}
            <div className="bg-[#1e1e2e]/90 border border-[#313244]/80 backdrop-blur-md px-8 py-5 rounded-2xl shadow-2xl max-w-sm w-full text-center border-t-2 border-t-[#cba6f7] mb-12 animate-fade-in">
                <div className="flex items-center justify-center gap-2.5 text-[#cdd6f4] text-sm font-extrabold tracking-wide min-h-[24px]">
                    <span className="animate-bounce text-base">{steps[stepIndex].emoji}</span>
                    <span className="animate-pulse">{steps[stepIndex].text}</span>
                </div>
            </div>
            
            {/* 3 pulsing cards skeleton layout */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full px-4 sm:px-6">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
            </div>
        </div>
    );
};

export default LoadingSpinner;