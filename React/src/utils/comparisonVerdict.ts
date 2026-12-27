import type { Laptop } from '../types/Laptop';
import { getCpuPerformance, getGpuPerformance, parseStorageToGb } from './formatters';

export type VerdictMetric = 'price' | 'cpu' | 'gpu' | 'ram' | 'weight' | 'storage' | 'score';

export interface Verdict {
    /** Metrics where this laptop alone is the best of the group */
    pros: VerdictMetric[];
    /** Metrics where this laptop alone is the worst of the group */
    cons: VerdictMetric[];
}

interface MetricRule {
    metric: VerdictMetric;
    /** 0 when the catalogue has no usable value */
    read: (item: Laptop) => number;
    lowerIsBetter?: boolean;
    /** Distance from the runner-up, relative to it, below which the two count as equal */
    minGap: number;
}

/** In order of how much they weigh on a purchase */
const RULES: MetricRule[] = [
    { metric: 'price', read: item => Number(item.Price), lowerIsBetter: true, minGap: 0.02 },
    { metric: 'gpu', read: item => getGpuPerformance(item.GPU).score, minGap: 0.05 },
    { metric: 'cpu', read: item => getCpuPerformance(item.CPU).score, minGap: 0.05 },
    { metric: 'ram', read: item => parseFloat(item.RAM), minGap: 0.05 },
    // The catalogue holds weights such as 0.002 kg: no laptop is under half a kilo
    { metric: 'weight', read: item => { const kg = parseFloat(item.ItemWeightKg); return kg >= 0.5 ? kg : 0; }, lowerIsBetter: true, minGap: 0.04 },
    { metric: 'storage', read: item => parseStorageToGb(item.Storage), minGap: 0.1 },
    { metric: 'score', read: item => Number(item.Score), minGap: 0.03 }
];

const MAX_PROS = 3;
const MAX_CONS = 2;

/** How far apart two laptops are on a metric, always positive */
export function getGap(metric: VerdictMetric, a: Laptop, b: Laptop): number {
    const rule = RULES.find(item => item.metric === metric);
    return rule ? Math.abs(rule.read(a) - rule.read(b)) : 0;
}

/** What each laptop wins and loses against the others. A metric counts only when known for all of them. */
export function getVerdicts(laptops: Laptop[]): Verdict[] {
    const verdicts: Verdict[] = laptops.map(() => ({ pros: [], cons: [] }));
    if (laptops.length < 2) return verdicts;

    for (const { metric, read, lowerIsBetter, minGap } of RULES) {
        const ranked = laptops
            .map((item, idx) => ({ idx, value: read(item) || 0 }))
            .sort((a, b) => lowerIsBetter ? a.value - b.value : b.value - a.value);
        if (ranked.some(({ value }) => value <= 0)) continue;

        const isApart = (a: number, b: number) => Math.abs(a - b) / b >= minGap;
        const [first, second] = ranked;
        const [beforeLast, last] = ranked.slice(-2);
        if (isApart(first.value, second.value)) verdicts[first.idx].pros.push(metric);
        if (isApart(last.value, beforeLast.value)) verdicts[last.idx].cons.push(metric);
    }

    // Between two laptops each loss is the other one's win: list every win once
    if (laptops.length === 2) return verdicts.map(({ pros }) => ({ pros, cons: [] }));

    return verdicts.map(({ pros, cons }) => ({ pros: pros.slice(0, MAX_PROS), cons: cons.slice(0, MAX_CONS) }));
}
