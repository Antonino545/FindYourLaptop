import { describe, it, expect } from 'vitest'
import { tierAdjustedScore } from '../utils/budgetTier'
import type { Laptop } from '../types/Laptop'

const laptop = (Score: number, Price: number) => ({ Score, Price }) as unknown as Laptop

describe('tierAdjustedScore', () => {
    it('leaves the score alone when no tier was picked', () => {
        expect(tierAdjustedScore(laptop(90, 300))).toBe(90)
        expect(tierAdjustedScore(laptop(90, 300), 0)).toBe(90)
    })

    it('ranks a laptop inside the tier above a cheaper one with a better score', () => {
        expect(tierAdjustedScore(laptop(88, 2200), 2000)).toBeGreaterThan(tierAdjustedScore(laptop(100, 900), 2000))
    })

    it('still prefers a much better match just below the tier', () => {
        expect(tierAdjustedScore(laptop(95, 1900), 2000)).toBeGreaterThan(tierAdjustedScore(laptop(70, 2200), 2000))
    })

    it('puts laptops without a price between the tier and the cheapest ones', () => {
        const unknown = tierAdjustedScore(laptop(90, 0), 2000)
        expect(unknown).toBeLessThan(tierAdjustedScore(laptop(90, 2000), 2000))
        expect(unknown).toBeGreaterThan(tierAdjustedScore(laptop(90, 200), 2000))
    })
})
