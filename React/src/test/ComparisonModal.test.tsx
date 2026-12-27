import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ComparisonModal from '../components/ComparisonModal'
import { LanguageProvider } from '../context/LanguageContext'
import type { Laptop } from '../types/Laptop'

const renderModal = (
  comparisonList: Laptop[],
  onClose = vi.fn(),
  onToggle = vi.fn()
) =>
  render(
    <MemoryRouter>
      <LanguageProvider>
        <ComparisonModal
          comparisonList={comparisonList}
          setShowComparisonModal={onClose}
          handleToggleCompare={onToggle}
        />
      </LanguageProvider>
    </MemoryRouter>
  )

const makeLaptop = (overrides: Partial<Laptop> = {}): Laptop => ({
  Title: 'Test Laptop',
  Images: 'https://example.com/img.jpg',
  Score: 80,
  CPU: 'Intel Core i7-12700H',
  RAM: '16',
  Storage: '512GB',
  GPU: 'NVIDIA RTX 3060',
  DedicatedGPU: true,
  ScreenSize: '15.6',
  Resolution: '1920x1080',
  OS: 'Windows',
  Brand: 'Acer',
  Year: 2023,
  ItemWeight: '2.0kg',
  ItemWeightKg: '2.0',
  LaptopMeasurements: '35x25x2cm',
  Touchscreen: false,
  Category: 'Gaming',
  Price: 1200,
  Store: 'Amazon',
  Product_code: 'TEST001',
  Affiliate_link: 'https://amazon.com/test',
  Convertible: false,
  ...overrides,
})

describe('ComparisonModal', () => {
  it('renders the modal with the comparison title', () => {
    renderModal([makeLaptop()])
    // The heading uses translation key 'comparisonTitle' — in IT: "Confronta laptop"
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading).toBeInTheDocument()
  })

  it('displays the laptop title and brand for a single laptop', () => {
    const laptop = makeLaptop({ Title: 'Acer Nitro 5', Brand: 'Acer' })
    renderModal([laptop])

    expect(screen.getAllByText('Acer Nitro 5').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Acer').length).toBeGreaterThan(0)
  })

  it('calls setShowComparisonModal(false) when the close button is clicked', () => {
    const onClose = vi.fn()
    renderModal([makeLaptop()], onClose)

    // The dialog's own close button comes first, before the per-laptop remove buttons
    const [closeBtn] = screen.getAllByRole('button', { name: /close|chiudi/i })
    fireEvent.click(closeBtn)

    expect(onClose).toHaveBeenCalledWith(false)
  })

  it('tells two laptops apart by how much each wins, without repeating it as a loss', () => {
    renderModal([
      makeLaptop({ Title: 'Laptop A', Product_code: 'A1', RAM: '32' }),
      makeLaptop({ Title: 'Laptop B', Product_code: 'B2', Price: 800 }),
    ])

    const [first, second] = ['Laptop A', 'Laptop B'].map(name => within(screen.getByText(name).closest('li')!))
    expect(first.getByText('16 GB di RAM in più')).toBeInTheDocument()
    expect(second.getByText('€400 in meno')).toBeInTheDocument()
    expect(screen.queryByText('Punti deboli')).not.toBeInTheDocument()
    expect(screen.getByText(/RTX 3060, 512 GB/)).toBeInTheDocument()
  })

  it('names the best and the worst among three laptops', () => {
    renderModal([
      makeLaptop({ Title: 'Laptop A', Product_code: 'A1', Price: 1500 }),
      makeLaptop({ Title: 'Laptop B', Product_code: 'B2', Price: 800 }),
      makeLaptop({ Title: 'Laptop C', Product_code: 'C3' }),
    ])

    expect(screen.getByText('Il meno caro')).toBeInTheDocument()
    expect(screen.getByText('Il più caro')).toBeInTheDocument()
  })

  it('keeps the full table, with its differences toggle, behind a link', () => {
    renderModal([makeLaptop({ Product_code: 'A1' }), makeLaptop({ Product_code: 'B2' })])
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /tutte le specifiche/i }))

    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByText(/differenze/i)).toBeInTheDocument()
  })

  it('does NOT show the differences toggle for a single laptop', () => {
    renderModal([makeLaptop()])

    expect(
      screen.queryByText(/differenze|differences|différences|Unterschiede/i)
    ).not.toBeInTheDocument()
  })

  it('renders a #1 badge for the first laptop', () => {
    renderModal([makeLaptop({ Title: 'Solo Laptop', Product_code: 'S1' })])
    expect(screen.getAllByText('#1').length).toBeGreaterThan(0)
  })

  it('renders #1 and #2 badges when two laptops are compared', () => {
    const l1 = makeLaptop({ Title: 'Laptop A', Product_code: 'A1' })
    const l2 = makeLaptop({ Title: 'Laptop B', Product_code: 'B2' })
    renderModal([l1, l2])

    expect(screen.getAllByText('#1').length).toBeGreaterThan(0)
    expect(screen.getAllByText('#2').length).toBeGreaterThan(0)
  })

  it('calls handleToggleCompare when a laptop remove button is clicked', () => {
    const onToggle = vi.fn()
    const laptop = makeLaptop()
    renderModal([laptop], vi.fn(), onToggle)

    // Remove buttons are the SVG ×/close icons inside the header of each laptop column
    const removeButtons = screen.getAllByTitle(/close|chiudi|cerrar|fermer|schließen/i)
    fireEvent.click(removeButtons[0])

    expect(onToggle).toHaveBeenCalledWith(laptop)
  })
})
