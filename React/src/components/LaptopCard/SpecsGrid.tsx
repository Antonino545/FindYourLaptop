import React from 'react';
import type { Laptop } from '../../types/Laptop';
import type { LucideProps } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { ChevronUp, ChevronDown } from 'lucide-react';
import { getCpuPerformance, getGpuPerformance } from '../../utils/formatters';

interface SpecItem {
    key: keyof Laptop;
    icon: React.ComponentType<LucideProps>;
    label: string;
    value: React.ReactNode;
    iconColor: string;
}

interface SpecsGridProps {
    specs: SpecItem[];
    laptop: Laptop;
    showAllSpecs: boolean;
    setShowAllSpecs: (show: boolean) => void;
    elevatedSpecKeys: Set<string>;
    activeTags: any[];
    t: (key: string) => string;
    mostRelevantLabel: string;
    gamingWarningLabel: string;
    toggleLabel: string;
}

const isSpecAvailable = (val: any): boolean => {
    if (val === undefined || val === null || val === "N/D" || val === "") {
        return false;
    }
    return !(typeof val === 'number' && val === 0);
};

export const SpecsGrid: React.FC<SpecsGridProps> = ({
    specs,
    laptop,
    showAllSpecs,
    setShowAllSpecs,
    elevatedSpecKeys,
    activeTags,
    t,
    mostRelevantLabel,
    gamingWarningLabel,
    toggleLabel
}) => {
    const primaryKeys = ['CPU', 'RAM', 'GPU', 'Storage', 'ScreenSize', 'ItemWeightKg'];
    const availableSpecs = specs.filter(spec => 
        primaryKeys.includes(String(spec.key)) || isSpecAvailable(laptop[spec.key])
    );
    const primarySpecsAvailable = availableSpecs.filter(spec => primaryKeys.includes(String(spec.key))).length;
    const hasHiddenSpecs = availableSpecs.length > primarySpecsAvailable;

    const visibleSpecs = showAllSpecs
        ? availableSpecs
        : availableSpecs.filter(spec => primaryKeys.includes(String(spec.key)));

    const cpuSpec = visibleSpecs.find(spec => spec.key === 'CPU');
    const gpuSpec = visibleSpecs.find(spec => spec.key === 'GPU');
    const otherSpecs = visibleSpecs.filter(spec => spec.key !== 'CPU' && spec.key !== 'GPU');

    const renderSpec = (spec: SpecItem, wide = false, key?: string) => {
        if (!spec) return null;
        const IconComponent = spec.icon;
        const isCpu = spec.key === 'CPU';
        const isGpu = spec.key === 'GPU';
        const isElevated = elevatedSpecKeys.has(spec.key);
        const gamingActive = activeTags.some(tag => tag.id === 'gaming');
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
                className={`relative bg-[#11111b]/35 border rounded-xl p-2 sm:p-3 backdrop-blur-sm transition-all duration-300 ${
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
        <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {cpuSpec && renderSpec(cpuSpec, true, 'CPU')}
                {gpuSpec && renderSpec(gpuSpec, true, 'GPU')}
                {otherSpecs.map(spec => {
                    const isElevated = elevatedSpecKeys.has(spec.key);
                    return renderSpec(spec, isElevated, spec.key);
                })}
            </div>
            {hasHiddenSpecs && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAllSpecs(!showAllSpecs)}
                    className="w-full text-xs font-bold text-[#cba6f7] hover:text-[#b4befe] hover:bg-[#cba6f7]/10 transition-colors py-1.5 rounded-xl border border-[#cba6f7]/20 hover:border-[#cba6f7]/40 cursor-pointer mt-1 flex items-center justify-center gap-1"
                >
                    <span>{toggleLabel}</span>
                    {showAllSpecs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </Button>
            )}
        </div>
    );
};
