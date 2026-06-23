import { describe, it, expect, vi, beforeAll } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LaptopCard from '../components/LaptopCard'
import { LanguageProvider } from '../context/LanguageContext'
import type { Laptop } from '../types/Laptop'

// jsdom doesn't implement IntersectionObserver — provide a stub
beforeAll(() => {
  const mockObserver = vi.fn().mockImplementation(function () {
    return {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    }
  })
  vi.stubGlobal('IntersectionObserver', mockObserver)
})

const renderCard = (laptopGroup: Laptop[], comparisonList: Laptop[] = [], onToggle = vi.fn()) =>
  render(
    <MemoryRouter>
      <LanguageProvider>
        <LaptopCard
          laptopGroup={laptopGroup}
          comparisonList={comparisonList}
          onToggleCompare={onToggle}
        />
      </LanguageProvider>
    </MemoryRouter>
  )

const baseLaptop: Laptop = {
  Title: 'Acer Nitro 5 AN515',
  Images: 'https://example.com/nitro5.jpg',
  Score: 82,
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
  ItemWeight: '2.2kg',
  ItemWeightKg: '2.2',
  LaptopMeasurements: '35x25x2cm',
  Touchscreen: false,
  Category: 'Gaming',
  Price: 1199,
  Store: 'Amazon',
  Product_code: 'NITRO5-001',
  Affiliate_link: 'https://amazon.com/nitro5',
  Convertible: false,
}

describe('LaptopCard', () => {
  it('renders the laptop title', () => {
    renderCard([baseLaptop])
    expect(screen.getByText('Acer Nitro 5 AN515')).toBeInTheDocument()
  })

  it('renders the laptop price', () => {
    renderCard([baseLaptop])
    expect(screen.getByText(/1\.199|1,199/)).toBeInTheDocument()
  })

  it('renders the affinity score badge', () => {
    renderCard([baseLaptop])
    // Score badge renders "82 %" in a single span — match with regex
    const badge = screen.getByText((content, element) => {
      return element?.tagName.toLowerCase() === 'span' && /^\s*82\s*%?\s*$/.test(content)
    })
    expect(badge).toBeInTheDocument()
  })

  it('renders the buy button when an affiliate link exists', () => {
    renderCard([baseLaptop])
    // "buy" translation key — in IT: "Acquista" or similar
    const buyBtn = screen.getByRole('button', { name: /acquista|buy|comprar|acheter|kaufen/i })
    expect(buyBtn).toBeInTheDocument()
  })

  it('renders CPU chip in the spec grid', () => {
    renderCard([baseLaptop])
    // CPU chips are rendered for each unique value; "i7" is part of the formatted CPU name
    expect(screen.getAllByText(/i7|12700/i).length).toBeGreaterThan(0)
  })

  it('renders RAM chip correctly', () => {
    renderCard([baseLaptop])
    expect(screen.getAllByText(/16\s*GB/i).length).toBeGreaterThan(0)
  })

  it('shows multiple RAM chips when the group has different RAM variants', () => {
    const variant8 = { ...baseLaptop, RAM: '8', Product_code: 'NITRO5-002', Price: 999 }
    renderCard([baseLaptop, variant8])

    // Both RAM values should appear as chips
    expect(screen.getAllByText(/16\s*GB/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/8\s*GB/i).length).toBeGreaterThan(0)
  })

  it('toggles the display of secondary specs when the collapse/expand button is clicked', () => {
    renderCard([baseLaptop])

    // "Windows" is OS, which is a secondary spec (should be hidden initially)
    expect(screen.queryByText('Windows')).not.toBeInTheDocument()

    // Find the toggle button
    const toggleBtn = screen.getByRole('button', { name: /mostra tutte le specifiche|show all specs/i })
    expect(toggleBtn).toBeInTheDocument()

    // Click it to expand
    fireEvent.click(toggleBtn)

    // Now secondary specs like OS ("Windows") should be visible
    expect(screen.getByText('Windows')).toBeInTheDocument()

    // The toggle button text should change to "Mostra meno" or "Show less"
    expect(screen.getByRole('button', { name: /mostra meno|show less/i })).toBeInTheDocument()

    // Click it again to collapse
    fireEvent.click(toggleBtn)

    // Secondary specs like OS ("Windows") should be hidden again
    expect(screen.queryByText('Windows')).not.toBeInTheDocument()
  })

  it('renders MatchReasons section when provided', () => {
    const laptopWithReasons = {
      ...baseLaptop,
      MatchReasons: ['Excellent gaming performance', 'RTX 3060 GPU'],
      Tradeoffs: ['Heavier than average'],
    }
    renderCard([laptopWithReasons])

    expect(screen.getByText('Excellent gaming performance')).toBeInTheDocument()
    expect(screen.getByText('RTX 3060 GPU')).toBeInTheDocument()
    expect(screen.getByText('Heavier than average')).toBeInTheDocument()
  })

  it('does not render MatchReasons section when empty', () => {
    renderCard([baseLaptop])
    // Without MatchReasons, the "why it matches" section should not appear
    expect(screen.queryByText('Why it matches')).not.toBeInTheDocument()
    expect(screen.queryByText('Perché è adatto')).not.toBeInTheDocument()
  })
})
