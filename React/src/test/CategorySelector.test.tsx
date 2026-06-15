import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CategorySelector from '../components/CategorySelector'
import { LanguageProvider } from '../context/LanguageContext'
import { CategoryData } from '../lib/CategoryData'

// Wrap with LanguageProvider since CategorySelector uses useLanguage()
const renderWithLanguage = (ui: React.ReactElement) =>
  render(<LanguageProvider>{ui}</LanguageProvider>)

const noSelection = { primary: null, secondary: null }

describe('CategorySelector', () => {
  it('renders all 8 category buttons', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={noSelection}
        handleCategorySelect={vi.fn()}
      />
    )

    // Each category has its emoji rendered inside a button
    const buttons = screen.getAllByRole('button')
    // At least 8 category buttons (there may be more if labels render separately)
    expect(buttons.length).toBeGreaterThanOrEqual(CategoryData.categories.length)
  })

  it('calls handleCategorySelect with the correct id when a category is clicked', () => {
    const handler = vi.fn()
    renderWithLanguage(
      <CategorySelector
        selectedCategories={noSelection}
        handleCategorySelect={handler}
      />
    )

    // Click the first category button (Workstation emoji 💼)
    const buttons = screen.getAllByRole('button')
    fireEvent.click(buttons[0])

    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(CategoryData.categories[0].id)
  })

  it('shows "1st" badge on the primary selected category', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: null }}
        handleCategorySelect={vi.fn()}
      />
    )

    expect(screen.getByText('1st')).toBeInTheDocument()
  })

  it('shows "2nd" badge on the secondary selected category', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: 'Travel' }}
        handleCategorySelect={vi.fn()}
      />
    )

    expect(screen.getByText('1st')).toBeInTheDocument()
    expect(screen.getByText('2nd')).toBeInTheDocument()
  })

  it('shows no badges when nothing is selected', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={noSelection}
        handleCategorySelect={vi.fn()}
      />
    )

    expect(screen.queryByText('1st')).not.toBeInTheDocument()
    expect(screen.queryByText('2nd')).not.toBeInTheDocument()
  })

  it('applies the primary (yellow) highlight class when a category is selected as primary', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: null }}
        handleCategorySelect={vi.fn()}
      />
    )

    // The Gaming button should have the yellow border class
    const badge = screen.getByText('1st')
    expect(badge.className).toContain('bg-yellow-400')
  })

  it('applies the secondary (blue) highlight class when a category is selected as secondary', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: 'Travel' }}
        handleCategorySelect={vi.fn()}
      />
    )

    const badge = screen.getByText('2nd')
    expect(badge.className).toContain('bg-blue-400')
  })
})
