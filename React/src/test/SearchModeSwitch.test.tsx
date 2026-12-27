import { describe, it, expect, vi, beforeAll } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import App from '../App'
import type { Laptop } from '../types/Laptop'

const laptop = {
  Title: 'Cheap work laptop', Images: '', Score: 90, CPU: 'i5-1235u', RAM: '16', Storage: '512gb', GPU: 'intel',
  OS: 'windows', Brand: 'Acer', Price: 480, Product_code: 'P1', Affiliate_link: 'https://example.com',
} as unknown as Laptop

vi.mock('../utils/laptopApi', async importOriginal => ({
  ...(await importOriginal<typeof import('../utils/laptopApi')>()),
  fetchLaptops: vi.fn(async () => [laptop]),
  fetchLaptopsSemantic: vi.fn(async () => [laptop]),
}))

beforeAll(() => {
  vi.stubGlobal('IntersectionObserver', vi.fn().mockImplementation(function () {
    return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }
  }))
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

describe('switching from words to categories', () => {
  it('drops the results and the budget of the written search', async () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Sotto i 500 €' }))
    await screen.findByText('Cheap work laptop')
    await waitFor(() => expect(screen.getByRole('slider')).toHaveValue('500'))

    fireEvent.click(screen.getByRole('button', { name: /scegliere per categoria/i }))
    expect(screen.queryByText('Cheap work laptop')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Gaming/ }))
    expect(screen.getByRole('slider')).toHaveValue('3000')
  })
})
