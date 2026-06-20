import { describe, it, expect } from 'vitest'
import type { Laptop } from '../types/Laptop'
import { filterLaptopsByBudget, filterLaptopsByAdvanced, normalizeLaptop, deduplicateLaptops } from '../utils/laptopApi'

// Mock laptop data
const mockLaptops: Laptop[] = [
  {
    Title: 'Gaming Laptop 1',
    Images: 'https://example.com/image1.jpg',
    Score: 85,
    CPU: 'Intel Core i7-12700H',
    RAM: '16',
    Storage: '1TB',
    GPU: 'NVIDIA RTX 3060',
    DedicatedGPU: true,
    ScreenSize: '15.6',
    Resolution: '1920x1080',
    OS: 'Windows',
    Brand: 'Acer',
    Year: 2022,
    ItemWeight: '2.5kg',
    ItemWeightKg: '2.5',
    LaptopMeasurements: '35x25x2cm',
    Touchscreen: false,
    Category: 'Gaming',
    Price: 1200,
    Store: 'Amazon',
    Product_code: 'ABC123',
    Affiliate_link: 'https://amazon.com/abc123',
    Convertible: false
  },
  {
    Title: 'Budget Laptop 2',
    Images: 'https://example.com/image2.jpg',
    Score: 70,
    CPU: 'Intel Core i3-1115G4',
    RAM: '8',
    Storage: '256GB',
    GPU: 'Intel UHD Graphics',
    DedicatedGPU: false,
    ScreenSize: '14',
    Resolution: '1920x1080',
    OS: 'Windows',
    Brand: 'HP',
    Year: 2021,
    ItemWeight: '1.8kg',
    ItemWeightKg: '1.8',
    LaptopMeasurements: '32x22x1.8cm',
    Touchscreen: false,
    Category: 'Everyday',
    Price: 550,
    Store: 'Euronics',
    Product_code: 'XYZ789',
    Affiliate_link: 'https://euronics.com/xyz789',
    Convertible: false
  },
  {
    Title: 'Apple MacBook Air',
    Images: 'https://example.com/image3.jpg',
    Score: 90,
    CPU: 'Apple M1',
    RAM: '8',
    Storage: '512GB',
    GPU: 'Apple M1 GPU',
    DedicatedGPU: false,
    ScreenSize: '13.3',
    Resolution: '2560x1600',
    OS: 'Mac',
    Brand: 'Apple',
    Year: 2022,
    ItemWeight: '1.24kg',
    ItemWeightKg: '1.24',
    LaptopMeasurements: '30x21x1.5cm',
    Touchscreen: false,
    Category: 'Travel',
    Price: 1100,
    Store: 'Apple',
    Product_code: 'MB123',
    Affiliate_link: 'https://apple.com/mb123',
    Convertible: false
  }
]

describe('filterLaptopsByBudget', () => {
  it('filters laptops within budget range', () => {
    const budget = { min: 500, max: 1000 }
    const filtered = filterLaptopsByBudget(mockLaptops, budget)
    
    expect(filtered).toHaveLength(1)
    expect(filtered[0].Title).toBe('Budget Laptop 2')
    expect(filtered[0].Price).toBe(550)
  })

  it('returns all laptops when budget includes all prices', () => {
    const budget = { min: 1, max: 2000 }
    const filtered = filterLaptopsByBudget(mockLaptops, budget)
    
    expect(filtered).toHaveLength(3)
  })

  it('returns empty array when no laptops match budget', () => {
    const budget = { min: 2000, max: 3000 }
    const filtered = filterLaptopsByBudget(mockLaptops, budget)
    
    expect(filtered).toHaveLength(0)
  })
})

describe('filterLaptopsByAdvanced', () => {
  it('filters by brand', () => {
    const filters = { ...mockFilters, brand: 'apple' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(1)
    expect(filtered[0].Brand).toBe('Apple')
  })

  it('filters by ram', () => {
    const filters = { ...mockFilters, ram: '8' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(2)
    expect(filtered.every(l => l.RAM === '8')).toBe(true)
  })

  it('filters by processor', () => {
    const filters = { ...mockFilters, processor: 'i3' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(1)
    expect(filtered[0].CPU).toContain('i3')
  })

  it('filters by gpu type (dedicated)', () => {
    const filters = { ...mockFilters, gpuType: 'dedicated' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(1)
    expect(filtered[0].DedicatedGPU).toBe(true)
  })

  it('filters by gpu type (integrated)', () => {
    const filters = { ...mockFilters, gpuType: 'integrated' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(2)
    expect(filtered.every(l => !l.DedicatedGPU)).toBe(true)
  })

  it('filters by screen size', () => {
    const filters = { ...mockFilters, screenSize: 'compact' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    // Only MacBook Air (13.3) is compact (< 14)
    expect(filtered).toHaveLength(1)
    expect(filtered[0].ScreenSize).toBe('13.3')
  })

  it('filters by os', () => {
    const filters = { ...mockFilters, os: 'mac' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(1)
    expect(filtered[0].OS).toBe('Mac')
  })

  it('filters by feature (lightweight)', () => {
    const filters = { ...mockFilters, feature: 'lightweight' }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(1)
    expect(filtered[0].ItemWeightKg).toBe('1.24')
  })

  it('applies multiple filters simultaneously', () => {
    const filters = { ...mockFilters, brand: 'apple', ram: '8', budget: { min: 1, max: 2000 } }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(1)
    expect(filtered[0].Brand).toBe('Apple')
    expect(filtered[0].RAM).toBe('8')
  })

  it('returns empty array when no filters match', () => {
    const filters = { ...mockFilters, brand: 'dell', ram: '64', budget: { min: 1, max: 2000 } }
    const filtered = filterLaptopsByAdvanced(mockLaptops, filters)
    
    expect(filtered).toHaveLength(0)
  })
})

const mockFilters = {
  os: '',
  ram: '',
  storage: '',
  processor: '',
  graphics: '',
  brand: '',
  gpuType: '',
  screenSize: '',
  feature: '',
  store: '',
  budget: { min: 1, max: 3000 }
}

describe('normalizeLaptop', () => {
  it('normalizes Predator brand to Acer and prepends Acer to Predator title', () => {
    const laptop: Laptop = {
      ...mockLaptops[0],
      Brand: 'Predator',
      Title: 'Predator Helios Neo 16 AI'
    }
    const result = normalizeLaptop(laptop)
    expect(result.Brand).toBe('Acer')
    expect(result.Title).toBe('Acer Predator Helios Neo 16 AI')
  })

  it('keeps Acer brand and prepends Acer to Predator title if not already present', () => {
    const laptop: Laptop = {
      ...mockLaptops[0],
      Brand: 'Acer',
      Title: 'Predator Helios Neo 16 AI'
    }
    const result = normalizeLaptop(laptop)
    expect(result.Brand).toBe('Acer')
    expect(result.Title).toBe('Acer Predator Helios Neo 16 AI')
  })

  it('does not prepend brand to title if it already starts with it', () => {
    const laptop: Laptop = {
      ...mockLaptops[0],
      Brand: 'Acer',
      Title: 'Acer Predator Helios Neo 16 AI'
    }
    const result = normalizeLaptop(laptop)
    expect(result.Brand).toBe('Acer')
    expect(result.Title).toBe('Acer Predator Helios Neo 16 AI')
  })

  it('prepends brand name to other brands if missing', () => {
    const laptop: Laptop = {
      ...mockLaptops[0],
      Brand: 'ASUS',
      Title: 'ROG Zephyrus G14'
    }
    const result = normalizeLaptop(laptop)
    expect(result.Brand).toBe('ASUS')
    expect(result.Title).toBe('ASUS ROG Zephyrus G14')
  })

  it('does not prepend brand name if it is already contained in the title elsewhere', () => {
    const laptop: Laptop = {
      ...mockLaptops[0],
      Brand: 'HP',
      Title: 'Notebook HP 15s-fq5040nl'
    }
    const result = normalizeLaptop(laptop)
    expect(result.Brand).toBe('HP')
    expect(result.Title).toBe('Notebook HP 15s-fq5040nl')
  })
})

describe('deduplicateLaptops', () => {
  it('filters out duplicates and keeps the cheaper model', () => {
    const laptops: Laptop[] = [
      {
        ...mockLaptops[0],
        Title: 'Laptop A v1',
        Price: 1200
      },
      {
        ...mockLaptops[0],
        Title: 'Laptop A v2',
        Price: 999
      }
    ]
    const deduplicated = deduplicateLaptops(laptops)
    expect(deduplicated).toHaveLength(1)
    expect(deduplicated[0].Price).toBe(999)
  })

  it('handles unique configurations separately', () => {
    const laptops: Laptop[] = [
      {
        ...mockLaptops[0],
        Title: 'Laptop A',
        RAM: '8',
        Price: 800
      },
      {
        ...mockLaptops[0],
        Title: 'Laptop B',
        RAM: '16',
        Price: 1000
      }
    ]
    const deduplicated = deduplicateLaptops(laptops)
    expect(deduplicated).toHaveLength(2)
  })
})
