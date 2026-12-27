import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { LanguageProvider } from '../context/LanguageContext'

// Mock Radix Select components as native select/option for robust jsdom testing
vi.mock('../components/ui/select', () => {
  return {
    Select: ({ value, onValueChange }: any) => (
      <select
        aria-label="Language selection"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
      >
        <option value="it">🇮🇹 IT</option>
        <option value="en">🇬🇧 EN</option>
        <option value="es">🇪🇸 ES</option>
        <option value="fr">🇫🇷 FR</option>
        <option value="de">🇩🇪 DE</option>
      </select>
    ),
    SelectTrigger: ({ children }: any) => <>{children}</>,
    SelectValue: () => null,
    SelectContent: ({ children }: any) => <>{children}</>,
    SelectItem: () => null,
  }
})

// Navbar uses <Link> from react-router-dom so it needs a Router context
const renderNavbar = () =>
  render(
    <MemoryRouter>
      <LanguageProvider>
        <Navbar />
      </LanguageProvider>
    </MemoryRouter>
  )

describe('Navbar', () => {
  it('renders the brand name', () => {
    renderNavbar()
    expect(screen.getByText('FindYourLaptop')).toBeInTheDocument()
  })

  it('shows the university prototype notice in the selected language', () => {
    renderNavbar()
    const select = screen.getByRole('combobox', { name: /language/i })

    fireEvent.change(select, { target: { value: 'en' } })
    expect(screen.getByRole('note')).toHaveTextContent('University prototype')

    fireEvent.change(select, { target: { value: 'it' } })
    expect(screen.getByRole('note')).toHaveTextContent('Prototipo universitario')
  })

  it('renders the language selector with all 5 options', () => {
    renderNavbar()

    const select = screen.getByRole('combobox', { name: /language/i }) as HTMLSelectElement
    expect(select).toBeInTheDocument()

    const options = Array.from(select.options).map(o => o.value)
    expect(options).toContain('it')
    expect(options).toContain('en')
    expect(options).toContain('es')
    expect(options).toContain('fr')
    expect(options).toContain('de')
  })

  it('defaults to Italian language', () => {
    renderNavbar()

    const select = screen.getByRole('combobox', { name: /language/i }) as HTMLSelectElement
    expect(select.value).toBe('it')
  })

  it('updates selected language when a new option is chosen', () => {
    renderNavbar()

    const select = screen.getByRole('combobox', { name: /language/i })
    fireEvent.change(select, { target: { value: 'en' } })

    expect((select as HTMLSelectElement).value).toBe('en')
  })

  it('brand name links to the home route', () => {
    renderNavbar()

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/')
  })
})
