import type { Laptop } from '../types/Laptop';

export const BUDGET_TIERS = [
    { key: 'affordable', from: 1, max: 600 },
    { key: 'intermediate', from: 600, max: 1200 },
    { key: 'premium', from: 1200, max: 2000 },
    { key: 'professional', from: 2000, max: 3000 }
] as const;

export interface Budget {
    min: number;
    max: number;
    /** Where the chosen price tier starts; 0 or missing when the person picked no tier */
    tierFrom?: number;
}

/** Score points a laptop loses when it is as far below the chosen tier as it can be */
const MAX_PENALTY = 40;

/**
 * Score used for ordering only. Picking a tier says "around this much", not just "at most":
 * cheaper laptops stay in the list, but the further below the tier they are the lower they rank.
 */
export function tierAdjustedScore(laptop: Laptop, tierFrom = 0): number {
    const score = Number(laptop.Score) || 0;
    if (tierFrom <= 1) return score;

    // Without a price we can't tell the tier, so it sits halfway
    const gap = laptop.Price ? Math.max(0, tierFrom - laptop.Price) / tierFrom : 0.5;
    return score - gap * MAX_PENALTY;
}
