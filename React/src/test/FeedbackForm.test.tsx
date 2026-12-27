import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FeedbackForm from '../components/FeedbackForm'
import { LanguageProvider } from '../context/LanguageContext'
import { submitFeedback } from '../utils/laptopApi'
import type { Laptop } from '../types/Laptop'

vi.mock('../utils/laptopApi', () => ({ submitFeedback: vi.fn(async () => true) }))

const results = [{ Title: 'Laptop', Product_code: 'P1' }] as unknown as Laptop[]
const filters = { os: 'windows' }

const renderForm = () => render(
  <LanguageProvider>
    <FeedbackForm query="portatile per mia figlia" searchMode="semantic" filters={filters} results={results} />
  </LanguageProvider>,
)

const submitWithReason = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'I prezzi sono errati' }))
  fireEvent.click(document.querySelector('button[type="submit"]')!)
  await screen.findByRole('status')
}

describe('FeedbackForm', () => {
  beforeEach(() => vi.mocked(submitFeedback).mockClear())

  it('sends a reason without text, along with the search details', async () => {
    renderForm()
    await submitWithReason()

    expect(submitFeedback).toHaveBeenCalledWith({
      query: 'portatile per mia figlia',
      feedback: '',
      feedbackReason: 'I prezzi sono errati',
      searchMode: 'semantic',
      filters,
      results,
    })
  })

  it('leaves the query out when the search details are unchecked', async () => {
    renderForm()
    fireEvent.click(screen.getByRole('checkbox'))
    await submitWithReason()

    expect(submitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({ query: '', filters: {}, results: [] }),
    )
  })
})
