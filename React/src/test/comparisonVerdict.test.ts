import { describe, it, expect } from 'vitest'
import { getVerdicts } from '../utils/comparisonVerdict'
import type { Laptop } from '../types/Laptop'

const make = (overrides: Partial<Laptop> = {}) => ({
  Price: 1000, Score: 80, CPU: 'Intel Core i7-12700H', GPU: 'NVIDIA RTX 3060', RAM: '16', Storage: '512GB',
  ItemWeightKg: '2.0', ...overrides,
}) as Laptop

describe('getVerdicts', () => {
  it('claims nothing when the laptops are equal or there is only one', () => {
    expect(getVerdicts([make(), make()])).toEqual([{ pros: [], cons: [] }, { pros: [], cons: [] }])
    expect(getVerdicts([make()])).toEqual([{ pros: [], cons: [] }])
  })

  it('gives no win to laptops that share first place, but still names the last one', () => {
    const [a, b, c] = getVerdicts([make({ RAM: '32' }), make({ RAM: '32' }), make()])
    expect(a.pros).toEqual([])
    expect(b.pros).toEqual([])
    expect(c.cons).toEqual(['ram'])
  })

  it('ignores negligible gaps', () => {
    expect(getVerdicts([make({ Price: 999 }), make()])[0].pros).toEqual([])
  })

  it('skips a metric when a value is missing or impossible', () => {
    const [a, b] = getVerdicts([make({ ItemWeightKg: '0.002', Price: 0 }), make()])
    expect(a).toEqual({ pros: [], cons: [] })
    expect(b).toEqual({ pros: [], cons: [] })
  })
})
