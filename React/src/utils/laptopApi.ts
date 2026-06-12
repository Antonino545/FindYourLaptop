import axios from 'axios';
import type { Laptop } from '../types/Laptop';

// Retrieve the token from Vite's environment variables
const HF_TOKEN = import.meta.env.VITE_TOKEN_KEY_SERVER;

async function retryRequest<T>(
    fn: () => Promise<T>,
    retries = 3,
    delay = 2000
): Promise<T> {
    try {
        return await fn();
    } catch (err) {
        if (retries <= 0) throw err;

        if (retries < 3) {
            await new Promise(res => setTimeout(res, delay));
        }

        return retryRequest(fn, retries - 1, delay * 2); // exponential backoff
    }
}

export async function fetchLaptops(
    category1: string,
    category2?: string | null
): Promise<Laptop[]> {
    const API_BASE_URL = import.meta.env.DEV ? '/ClassifiedLaptop/' : (import.meta.env.VITE_API_URL || '') + '/ClassifiedLaptop/';
    const filename = category2 ? `${category1.trim()}_${category2.trim()}` : category1.trim();

    try {
        const response = await retryRequest(() =>
            axios.post(
                `${API_BASE_URL}${filename}`,
                {},
                {
                    timeout: 10000,
                    // Pass the token inside the headers configuration
                    headers: HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {}
                }
            )
        );

        if (!response || !response.data || response.data === 'Nodata' || (Array.isArray(response.data) && response.data.length === 0)) {
            return [];
        }
        return Array.isArray(response.data) ? response.data.map((l: Laptop) => ({ ...l })) : [];
    } catch {
        return [];
    }
}

export async function fetchLaptopsSemantic(
    query: string,
    filters: any
): Promise<Laptop[]> {
    const API_BASE_URL = import.meta.env.DEV ? '/SemanticSearch' : (import.meta.env.VITE_API_URL || '') + '/SemanticSearch';
    try {
        const response = await retryRequest(() =>
            axios.post(
                API_BASE_URL,
                { query, filters },
                {
                    timeout: 15000,
                    // Pass the token inside the headers configuration
                    headers: HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {}
                }
            )
        );

        if (!response || !response.data || response.data === 'Nodata' || (Array.isArray(response.data) && response.data.length === 0)) {
            return [];
        }
        return Array.isArray(response.data) ? response.data.map((l: Laptop) => ({ ...l })) : [];
    } catch {
        return [];
    }
}

export function filterLaptopsByBudget(laptops: Laptop[], budget: { min: number; max: number }): Laptop[] {
    return laptops.filter(laptop => laptop.Price >= budget.min && laptop.Price <= budget.max);
}

export function filterLaptopsByAdvanced(laptops: Laptop[], filters: {
    os: string;
    ram: string;
    storage: string;
    processor: string;
    graphics: string;
    store: string;
    budget: { min: number; max: number };
}): Laptop[] {
    console.log(filters);
    return laptops.filter(laptop => {
        if (filters.os && !laptop.OS.toLowerCase().includes(filters.os.toLowerCase())) return false;
        if (filters.processor && !laptop.CPU.toLowerCase().includes(filters.processor.toLowerCase())) return false;
        if (filters.ram && Number(laptop.RAM) !== Number(filters.ram)) return false;
        if (filters.storage && !laptop.Storage.toString().includes(filters.storage.toString())) return false;
        if (filters.store && (!laptop.Store || !laptop.Store.toLowerCase().includes(filters.store.toLowerCase()))) return false;
        return !(filters.graphics && laptop.GPU !== filters.graphics);
    });
}