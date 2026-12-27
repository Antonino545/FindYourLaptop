import React from 'react';
import type { Laptop } from '../../types/Laptop';
import { Meter } from "@/components/ui/meter";
import { getCpuPerformance, getGpuPerformance } from '../../utils/formatters';

export interface SpecItem {
    key: keyof Laptop;
    label: string;
    value: React.ReactNode;
}

interface SpecsGridProps {
    specs: SpecItem[];
    laptop: Laptop;
    elevatedSpecKeys: Set<string>;
    activeTags: { id: string }[];
    t: (key: string) => string;
    mostRelevantLabel: string;
    gamingWarningLabel: string;
}

export const SpecsGrid: React.FC<SpecsGridProps> = ({
    specs,
    laptop,
    elevatedSpecKeys,
    activeTags,
    t,
    mostRelevantLabel,
    gamingWarningLabel
}) => {
    const gamingActive = activeTags.some(tag => tag.id === 'gaming');

    const performanceOf = (key: keyof Laptop) => {
        if (key === 'CPU') return getCpuPerformance(laptop.CPU, laptop.Category).score;
        if (key === 'GPU') return getGpuPerformance(laptop.GPU, laptop.Category).score;
        return null;
    };

    return (
        <dl className="divide-y border-t text-sm">
            {specs.map(spec => {
                const performance = performanceOf(spec.key);
                return (
                    <div key={spec.key} className="grid grid-cols-[6.5rem_1fr] gap-x-3 py-2">
                        <dt className="text-muted-foreground">
                            {elevatedSpecKeys.has(spec.key) ? (
                                <span
                                    title={mostRelevantLabel}
                                    className="-mx-1 rounded-sm bg-highlight px-1 font-semibold text-highlight-foreground"
                                >
                                    {spec.label}
                                </span>
                            ) : spec.label}
                        </dt>
                        <dd className="type-data min-w-0 font-semibold break-words">
                            <div>{spec.value}</div>
                            {spec.key === 'GPU' && gamingActive && !laptop.DedicatedGPU && (
                                <div className="text-xs text-destructive">{gamingWarningLabel}</div>
                            )}
                            {performance !== null && (
                                <div className="mt-1.5 flex items-center gap-2 text-xs font-normal text-muted-foreground">
                                    <Meter value={performance} />
                                    <span className="shrink-0">
                                        <span className="sr-only">{t('performance')} </span>
                                        {performance}%
                                    </span>
                                </div>
                            )}
                        </dd>
                    </div>
                );
            })}
        </dl>
    );
};
