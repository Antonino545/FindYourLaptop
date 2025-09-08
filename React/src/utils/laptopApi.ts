import axios from 'axios';
import type {Laptop} from '../types/Laptop';

export async function fetchLaptops(
  category1: string,
  category2: string
): Promise<Laptop[]> {
  const API_BASE_URL = 'ClassifiedLaptop/'; // Use relative path for Vite proxy
  const filename = `${category1.trim()}_${category2.trim()}`;
  try {
    const response = await axios.post(`${import.meta.env.VITE_API_URL}/${API_BASE_URL}${filename}`, {}, { timeout: 10000 });
    if (!response || !response.data || response.data === 'Nodata' || (Array.isArray(response.data) && response.data.length === 0)) {
      return [];
    }
    console.log(response.data);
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
    budget: { min: number; max: number };
}): Laptop[] {
  return laptops.filter(laptop => {
    if (filters.os && !laptop.OS.toLowerCase().includes(filters.os.toLowerCase())) return false;
    if (filters.processor && laptop.CPU.toLowerCase().includes(filters.processor.toLowerCase())) return false;
    if (filters.ram && Number(laptop.RAM) !== Number(filters.ram)) return false;
      if (filters.storage && !laptop.Storage.toString().includes(filters.storage.toString())) return false;
    return !(filters.graphics && laptop.GPU !== filters.graphics);
  });
}
