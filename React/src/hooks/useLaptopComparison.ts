import type { Laptop } from '../types/Laptop';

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

    return {
        bestPriceIdx: getBestPriceIdx(),
        bestScoreIdx: getBestScoreIdx(),
        bestRamIdx: getBestRamIdx(),
        bestStorageIdx: getBestStorageIdx(),
    };
}
