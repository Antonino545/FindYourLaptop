import { describe, it, expect } from 'vitest'
import { CategoryData } from '../lib/CategoryData'
import translations from '../translations/translations.json'

const idFor = (title: string) =>
  CategoryData.categories.find(
    c => (translations.en as Record<string, string>)[c.titleKey] === title
  )?.id

describe('CategoryData', () => {
  // The ids are the category names the API ranks by
  it('searches the category written on the button', () => {
    expect(idFor('Office')).toBe('Office')
    expect(idFor('Business')).toBe('Professional')
  })
})
