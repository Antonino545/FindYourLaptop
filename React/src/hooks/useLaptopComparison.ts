import type { Laptop } from '../types/Laptop';
import { getGpuPerformance } from '../utils/formatters';

export function useLaptopComparison(comparisonList: Laptop[]) {
    const getBestPriceIdx = () => {
        if (comparisonList.length <= 1) return -1;
        let minVal = Number.MAX_VALUE;
        let bestIdx = -1;
        comparisonList.forEach((item, idx) => {
            if (item.Price && item.Price < minVal) {
                minVal = item.Price;
                bestIdx = idx;
            }
        });
        return bestIdx;
    };

    const getBestScoreIdx = () => {
        if (comparisonList.length <= 1) return -1;
        let maxVal = -1;
        let bestIdx = -1;
        comparisonList.forEach((item, idx) => {
            if (item.Score && item.Score > maxVal) {
                maxVal = item.Score;
                bestIdx = idx;
            }
        });
        return bestIdx;
    };

    const getBestRamIdx = () => {
        if (comparisonList.length <= 1) return -1;
        const parseRam = (ram: string) => {
            const m = String(ram).match(/(\d+)/);
            return m ? parseInt(m[1]) : 0;
        };
        let maxVal = -1;
        let bestIdx = -1;
        comparisonList.forEach((item, idx) => {
            const val = parseRam(item.RAM);
            if (val > maxVal) {
                maxVal = val;
                bestIdx = idx;
            }
        });
        return bestIdx;
    };

    const getBestStorageIdx = () => {
        if (comparisonList.length <= 1) return -1;
        const parseStorage = (storage: string) => {
            const clean = String(storage).toLowerCase();
            let total = 0;
            const matches = clean.matchAll(/(\d+)\s*(gb|tb)/g);
            for (const match of matches) {
                const num = parseInt(match[1]);
                const unit = match[2];
                total += unit === 'tb' ? num * 1024 : num;
            }
            return total;
        };
        let maxVal = -1;
        let bestIdx = -1;
        comparisonList.forEach((item, idx) => {
            const val = parseStorage(item.Storage);
            if (val > maxVal) {
                maxVal = val;
                bestIdx = idx;
            }
        });
        return bestIdx;
    };

    const getBestGpuIdx = () => {
        if (comparisonList.length <= 1) return -1;
        let maxVal = -1;
        let bestIdx = -1;
        comparisonList.forEach((item, idx) => {
            const perf = getGpuPerformance(item.GPU);
            if (perf.score > maxVal) {
                maxVal = perf.score;
                bestIdx = idx;
            }
        });
        return bestIdx;
    };

    const getBestWeightIdx = () => {
        if (comparisonList.length <= 1) return -1;
        let minVal = Number.MAX_VALUE;
        let bestIdx = -1;
        comparisonList.forEach((item, idx) => {
            if (item.ItemWeightKg) {
                const val = parseFloat(item.ItemWeightKg);
                if (val > 0 && val < minVal) {
                    minVal = val;
                    bestIdx = idx;
                }
            }
        });
        return bestIdx;
    };

    const getBestResolutionIdx = () => {
        if (comparisonList.length <= 1) return -1;
        const parseResolutionPixels = (res: string) => {
            if (!res) return 0;
            const m = res.toLowerCase().match(/(\d+)\s*[x×]\s*(\d+)/);
            if (m) {
                return parseInt(m[1]) * parseInt(m[2]);
            }
            if (res.toLowerCase().includes('4k') || res.toLowerCase().includes('uhd')) return 3840 * 2160;
            if (res.toLowerCase().includes('2k') || res.toLowerCase().includes('qhd')) return 2560 * 1440;
            if (res.toLowerCase().includes('fhd') || res.toLowerCase().includes('1080p')) return 1920 * 1080;
            return 0;
        };
        let maxVal = -1;
        let bestIdx = -1;
        comparisonList.forEach((item, idx) => {
            const val = parseResolutionPixels(item.Resolution || '');
            if (val > maxVal) {
                maxVal = val;
                bestIdx = idx;
            }
        });
        return bestIdx;
    };

    return {
        bestPriceIdx: getBestPriceIdx(),
        bestScoreIdx: getBestScoreIdx(),
        bestRamIdx: getBestRamIdx(),
        bestStorageIdx: getBestStorageIdx(),
        bestGpuIdx: getBestGpuIdx(),
        bestWeightIdx: getBestWeightIdx(),
        bestResolutionIdx: getBestResolutionIdx(),
    };
}
