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

    // Each category is a button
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

    // Click the first category button (Workstation)
    const buttons = screen.getAllByRole('button')
    fireEvent.click(buttons[0])

    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(CategoryData.categories[0].id)
  })

  it('shows "1" badge on the primary selected category', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: null }}
        handleCategorySelect={vi.fn()}
      />
    )

    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('shows "2" badge on the secondary selected category', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: 'Travel' }}
        handleCategorySelect={vi.fn()}
      />
    )

    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('shows no badges when nothing is selected', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={noSelection}
        handleCategorySelect={vi.fn()}
      />
    )

    expect(screen.queryByText('1')).not.toBeInTheDocument()
    expect(screen.queryByText('2')).not.toBeInTheDocument()
  })

  it('applies the solid primary class when a category is selected as primary', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: null }}
        handleCategorySelect={vi.fn()}
      />
    )

    // The first choice is filled
    const badge = screen.getByText('1')
    expect(badge.className).toContain('bg-foreground')
  })

  it('applies the outlined badge when a category is selected as secondary', () => {
    renderWithLanguage(
      <CategorySelector
        selectedCategories={{ primary: 'Gaming', secondary: 'Travel' }}
        handleCategorySelect={vi.fn()}
      />
    )

    const badge = screen.getByText('2')
    expect(badge.className).toContain('bg-card')
  })
})
