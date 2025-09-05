import axios from 'axios';
import type {Laptop} from '../types/Laptop';

export async function fetchLaptops(
  category1: string,
  category2: string
): Promise<Laptop[]> {
  const API_BASE_URL = '/ClassifiedLaptop/'; // Use relative path for Vite proxy
  const filename = `${category1.trim()}_${category2.trim()}`;
  try {
    const response = await axios.post(`${API_BASE_URL}${filename}`, {}, { timeout: 10000 });
    if (!response || !response.data || response.data === 'Nodata' || (Array.isArray(response.data) && response.data.length === 0)) {
      return [];
    }
    console.log(response.data);
    return Array.isArray(response.data) ? response.data.map((l: any) => ({ ...l })) : [];
  } catch (error) {
    return [];
  }
}

export function filterLaptopsByBudget(laptops: Laptop[], budget: { min: number; max: number }): Laptop[] {
  return laptops.filter(laptop => {
    if (typeof laptop.Price !== 'number') return false;
    return laptop.Price >= budget.min && laptop.Price <= budget.max;
  });
}

export function filterLaptopsByAdvanced(laptops: Laptop[], filters: any): Laptop[] {
  // TODO: Implement advanced filters (os, screenSize, ram, gpuType)
  return laptops;
}
