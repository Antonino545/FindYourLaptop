import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { LanguageProvider } from '../context/LanguageContext'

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
