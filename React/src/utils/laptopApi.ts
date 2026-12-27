import axios from 'axios';
import type { Laptop } from '../types/Laptop';

// Retrieve the token from Vite's environment variables
const HF_TOKEN = import.meta.env.VITE_TOKEN_KEY_SERVER;

export function normalizeLaptop(laptop: Laptop): Laptop {
    const normalized = { ...laptop };
    
    // Normalize Brand
    let brand = (normalized.Brand || '').trim();
    brand = brand.replace(/\s+(inc\.?|co\.?|ltd\.?|corp\.?|corporation)$/i, '');
    const brandLower = brand.toLowerCase();
    
    if (brandLower.includes('asus')) {
        normalized.Brand = 'ASUS';
    } else if (brandLower.includes('lenovo')) {
        normalized.Brand = 'Lenovo';
    } else if (brandLower.includes('apple')) {
        normalized.Brand = 'Apple';
    } else if (brandLower.includes('dell')) {
        normalized.Brand = 'Dell';
    } else if (brandLower.includes('hp') || brandLower.includes('hewlett')) {
        normalized.Brand = 'HP';
    } else if (brandLower.includes('acer') || brandLower.includes('predator')) {
        normalized.Brand = 'Acer';
    } else if (brandLower.includes('msi')) {
        normalized.Brand = 'MSI';
    } else if (brandLower.includes('gigabyte')) {
        normalized.Brand = 'Gigabyte';
    } else if (brandLower.includes('samsung')) {
        normalized.Brand = 'Samsung';
    } else if (brandLower.includes('microsoft')) {
        normalized.Brand = 'Microsoft';
    } else if (brand) {
        normalized.Brand = brand.charAt(0).toUpperCase() + brand.slice(1);
    } else {
        normalized.Brand = 'Unknown';
    }

    // Normalize Title
    let title = (normalized.Title || '').trim();
    if (title) {
        const titleLower = title.toLowerCase();
        const brandName = normalized.Brand;
        const brandNameLower = brandName.toLowerCase();
        
        // Special case for Acer / Predator
        if (brandNameLower === 'acer') {
            const hasAcer = titleLower.includes('acer');
            if (titleLower.startsWith('predator')) {
                title = `Acer ${title}`;
            } else if (!hasAcer && !titleLower.startsWith('acer')) {
                title = `Acer ${title}`;
            }
        } else if (brandName && brandNameLower !== 'unknown') {
            const hasBrand = titleLower.includes(brandNameLower);
            if (!hasBrand && !titleLower.startsWith(brandNameLower)) {
                title = `${brandName} ${title}`;
            }
        }
        normalized.Title = title;
    }
    
    return normalized;
}

async function retryRequest<T>(
    fn: () => Promise<T>,
    retries = 3,
    delay = 2000
): Promise<T> {
    try {
        return await fn();
    } catch (err) {
        if (axios.isCancel(err)) throw err;
        if (retries <= 0) throw err;

        if (retries < 3) {
            await new Promise(res => setTimeout(res, delay));
        }

        return retryRequest(fn, retries - 1, delay * 2); // exponential backoff
    }
}

export function getApiEndpoint(endpointPath: string): string {
    const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
    if (import.meta.env.DEV) {
        return cleanPath;
    }
    const raw = (import.meta.env.VITE_API_URL || '').trim();
    // In production/Docker, if VITE_API_URL is unset or points to local host,
    // use relative paths so Nginx reverse proxy routes traffic internally to backend
    if (!raw || raw.includes('localhost') || raw.includes('127.0.0.1')) {
        return cleanPath;
    }
    const cleanBase = raw.replace(/\/+$/, '');
    return `${cleanBase}${cleanPath}`;
}

export async function fetchLaptops(
    category1: string,
    category2?: string | null,
    signal?: AbortSignal
): Promise<Laptop[]> {
    const filename = category2 ? `${category1.trim()}_${category2.trim()}` : category1.trim();
    const url = getApiEndpoint(`/ClassifiedLaptop/${filename}`);

    try {
        const response = await retryRequest(() =>
            axios.post(
                url,
                {},
                {
                    timeout: 10000,
                    // Pass the token inside the headers configuration
                    headers: HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {},
                    signal
                }
            )
        );

        if (!response || !response.data || response.data === 'Nodata' || (Array.isArray(response.data) && response.data.length === 0)) {
            return [];
        }
        const laptops = Array.isArray(response.data) ? response.data.map((l: Laptop) => normalizeLaptop(l)) : [];
        return deduplicateLaptops(laptops);
    } catch (err) {
        if (axios.isCancel(err)) throw err;
        return [];
    }
}


// For non-React contexts (e.g., tests), default to 'it' matching LanguageContext
function getLanguageOrDefault(): string {
    try {
        const language = localStorage.getItem('language');
        return language || 'it';
    } catch {
        return 'it'; // Default fallback if localStorage is unavailable
    }
}

export async function fetchLaptopsSemantic(
    query: string,
    filters: any,
    tags: string[],
    signal?: AbortSignal,
    language?: string
): Promise<Laptop[]> {
    const url = getApiEndpoint('/SemanticSearch');
    const lang = language || getLanguageOrDefault();
    
    try {
        const response = await retryRequest(() =>
            axios.post(
                url,
                { query, filters, tags, lang },
                {
                    timeout: 15000,
                    // Pass the token inside the headers configuration
                    headers: HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {},
                    signal
                }
            )
        );

        if (!response || !response.data || response.data === 'Nodata' || (Array.isArray(response.data) && response.data.length === 0)) {
            return [];
        }
        const laptops = Array.isArray(response.data) ? response.data.map((l: Laptop) => normalizeLaptop(l)) : [];
        return deduplicateLaptops(laptops);
    } catch (err) {
        if (axios.isCancel(err)) throw err;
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
    brand: string;
    gpuType: string;
    screenSize: string;
    feature: string;
    store?: string;
    budget: { min: number; max: number };
}): Laptop[] {
    return laptops.filter(laptop => {
        if (filters.os) {
            const norm = (s: string) => s.toLowerCase().replace(/[-\s]/g, '');
            if (!norm(laptop.OS || '').includes(norm(filters.os))) return false;
        }

        if (filters.processor) {
            let cpuFilter = filters.processor.toLowerCase();
            if (cpuFilter.startsWith('ryzen')) {
                cpuFilter = cpuFilter.replace('ryzen', 'r');
            }
            if (!(laptop.CPU || '').toLowerCase().includes(cpuFilter)) return false;
        }

        if (filters.ram) {
            const laptopRam = parseInt(String(laptop.RAM ?? ''), 10);
            const filterRam = parseInt(String(filters.ram), 10);
            if (isNaN(laptopRam) || laptopRam !== filterRam) return false;
        }

        if (filters.storage) {
            const storageStr = String(laptop.Storage || '').toLowerCase().replace(/\s+/g, '');
            const filterStr = String(filters.storage).toLowerCase().replace(/\s+/g, '');
            if (!storageStr.includes(filterStr)) return false;
        }
        if (filters.store && (!laptop.Store || !laptop.Store.toLowerCase().includes(filters.store.toLowerCase()))) return false;
        if (filters.brand && (!laptop.Brand || !laptop.Brand.toLowerCase().includes(filters.brand.toLowerCase()))) return false;
        
        if (filters.gpuType) {
            const isDedicated = laptop.DedicatedGPU;
            if (filters.gpuType === 'dedicated' && !isDedicated) return false;
            if (filters.gpuType === 'integrated' && isDedicated) return false;
        }

        if (filters.screenSize) {
            const size = parseFloat(String(laptop.ScreenSize));
            if (!isNaN(size)) {
                if (filters.screenSize === 'compact' && size >= 14) return false;
                if (filters.screenSize === 'medium' && (size < 14 || size >= 15.6)) return false;
                if (filters.screenSize === 'large' && (size < 15.6 || size >= 16)) return false;
                if (filters.screenSize === 'huge' && size < 16) return false;
            } else {
                return false;
            }
        }

        if (filters.feature) {
            if (filters.feature === 'touchscreen' && !laptop.Touchscreen) return false;
            if (filters.feature === 'convertible' && !laptop.Convertible) return false;
            if (filters.feature === 'lightweight') {
                const w = parseFloat(String(laptop.ItemWeightKg));
                if (isNaN(w) || w <= 0 || w > 1.5) return false;
            }
        }

        if (filters.graphics) {
            const gpuLower = laptop.GPU.toLowerCase();
            const filterLower = filters.graphics.toLowerCase();
            if (filterLower === 'nvidia') {
                if (!gpuLower.includes('nvidia') && !gpuLower.includes('rtx') && !gpuLower.includes('gtx') && !gpuLower.includes('geforce') && !gpuLower.includes('quadro')) {
                    return false;
                }
            } else if (filterLower === 'amd') {
                if (!gpuLower.includes('amd') && !gpuLower.includes('radeon') && !gpuLower.includes('rx')) {
                    return false;
                }
            } else {
                if (!gpuLower.includes(filterLower)) return false;
            }
        }

        return true;
    });
}

export interface FeedbackPayload {
    query: string;
    feedback: string;
    feedbackReason: string;
    searchMode: 'classic' | 'semantic';
    filters: any;
    results: Laptop[];
}

export async function submitFeedback(payload: FeedbackPayload): Promise<boolean> {
    const url = getApiEndpoint('/SubmitFeedback');
    try {
        const response = await axios.post(
            url,
            payload,
            {
                timeout: 10000,
                headers: HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {}
            }
        );
        return response?.data?.status === 'success';
    } catch (err) {
        console.error('Error submitting feedback:', err);
        return false;
    }
}

export function deduplicateLaptops(laptops: Laptop[]): Laptop[] {
    const seen = new Map<string, Laptop>();
    
    laptops.forEach(laptop => {
        const brand = (laptop.Brand || '').trim().toLowerCase();
        const cpu = (laptop.CPU || '').trim().toLowerCase();
        const gpu = (laptop.GPU || '').trim().toLowerCase();
        const ram = String(laptop.RAM || '').trim().toLowerCase();
        const storage = String(laptop.Storage || '').trim().toLowerCase();
        const screenSize = laptop.ScreenSize ? parseFloat(String(laptop.ScreenSize)).toFixed(1) : '';
        const os = (laptop.OS || '').trim().toLowerCase();
        
        const key = `${brand}|${cpu}|${gpu}|${ram}|${storage}|${screenSize}|${os}`;
        
        const existing = seen.get(key);
        if (!existing) {
            seen.set(key, laptop);
        } else {
            const pExisting = existing.Price || 0;
            const pCurrent = laptop.Price || 0;
            
            // Keep the cheaper one. If one is 0/missing, prefer the valid price.
            if (pCurrent > 0 && (pExisting === 0 || pCurrent < pExisting)) {
                seen.set(key, laptop);
            }
        }
    });
    
    return Array.from(seen.values());
}