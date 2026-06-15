import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import BudgetSelector from '../components/BudgetSelector'
import { LanguageProvider } from '../context/LanguageContext'

const renderWithLanguage = (ui: React.ReactElement) =>
  render(<LanguageProvider>{ui}</LanguageProvider>)

const defaultFilters = { budget: { min: 1, max: 3000 } }

describe('BudgetSelector', () => {
  it('renders the budget range slider', () => {
    renderWithLanguage(
      <BudgetSelector filters={defaultFilters} handleBudgetChange={vi.fn()} />
    )

    const slider = screen.getByRole('slider')
    expect(slider).toBeInTheDocument()
    expect(slider).toHaveAttribute('type', 'range')
  })

  it('renders all 4 preset budget buttons', () => {
    renderWithLanguage(
      <BudgetSelector filters={defaultFilters} handleBudgetChange={vi.fn()} />
    )

    // 4 preset labels (in default IT language)
    expect(screen.getByText('Economico')).toBeInTheDocument()
    expect(screen.getByText('Intermedio')).toBeInTheDocument()
    expect(screen.getByText('Premium')).toBeInTheDocument()
    expect(screen.getByText('Professionale')).toBeInTheDocument()
  })

  it('slider reflects the current budget max value', () => {
    renderWithLanguage(
      <BudgetSelector
        filters={{ budget: { min: 1, max: 1200 } }}
        handleBudgetChange={vi.fn()}
      />
    )

    const slider = screen.getByRole('slider') as HTMLInputElement
    expect(slider.value).toBe('1200')
  })

  it('calls handleBudgetChange when slider is moved', () => {
    const handler = vi.fn()
    renderWithLanguage(
      <BudgetSelector filters={defaultFilters} handleBudgetChange={handler} />
    )

    const slider = screen.getByRole('slider')
    fireEvent.change(slider, { target: { value: '1500' } })

    // Should call for both 'min' and 'max'
    expect(handler).toHaveBeenCalledWith('min', '1')
    expect(handler).toHaveBeenCalledWith('max', '1500')
  })

  it('calls handleBudgetChange with correct max when a preset chip is clicked', () => {
    const handler = vi.fn()
    renderWithLanguage(
      <BudgetSelector filters={defaultFilters} handleBudgetChange={handler} />
    )

    // Click "Economico" which maps to max=600
    fireEvent.click(screen.getByText('Economico'))

    expect(handler).toHaveBeenCalledWith('min', '1')
    expect(handler).toHaveBeenCalledWith('max', '600')
  })

  it('marks the active preset chip with the purple active style', () => {
    renderWithLanguage(
      <BudgetSelector
        filters={{ budget: { min: 1, max: 600 } }}
        handleBudgetChange={vi.fn()}
      />
    )

    const chip = screen.getByText('Economico')
    // Active chip has the purple background class
    expect(chip.className).toContain('bg-[#cba6f7]')
  })

  it('shows the description text for the active preset', () => {
    renderWithLanguage(
      <BudgetSelector
        filters={{ budget: { min: 1, max: 600 } }}
        handleBudgetChange={vi.fn()}
      />
    )

    // Italian description for "affordable" preset
    expect(
      screen.getByText('Ideale per compiti quotidiani, scuola e navigazione.')
    ).toBeInTheDocument()
  })

  it('does not show description text when no preset is active', () => {
    renderWithLanguage(
      <BudgetSelector
        filters={{ budget: { min: 1, max: 750 } }}
        handleBudgetChange={vi.fn()}
      />
    )

    // 750 doesn't match any preset, so no description should appear
    expect(
      screen.queryByText('Ideale per compiti quotidiani, scuola e navigazione.')
    ).not.toBeInTheDocument()
  })
})
