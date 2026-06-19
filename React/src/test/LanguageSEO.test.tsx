import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { LanguageProvider, useLanguage } from '../context/LanguageContext'
import SEOContent from '../components/SEOContent'

const TestComponent = () => {
  const { language, setLanguage } = useLanguage()
  return (
    <div>
      <span data-testid="lang-val">{language}</span>
      <button data-testid="change-btn" onClick={() => setLanguage('en')}>
        Change to English
      </button>
    </div>
  )
}

describe('Multilingual SEO and Lang Parameters', () => {
  let originalLocationSearch: string

  beforeEach(() => {
    originalLocationSearch = window.location.search
    // Reset path/query
    window.history.pushState({}, '', '/')
    // Clear head elements to start fresh
    document.querySelectorAll('link[rel="alternate"]').forEach(e => e.remove())
    const faqScript = document.getElementById('faq-jsonld')
    if (faqScript) faqScript.remove()
    localStorage.clear()
  })

  afterEach(() => {
    // Reset query parameters
    window.history.pushState({}, '', '/' + originalLocationSearch)
    // Clean up injected elements
    document.querySelectorAll('link[rel="alternate"]').forEach(e => e.remove())
    const faqScript = document.getElementById('faq-jsonld')
    if (faqScript) faqScript.remove()
    localStorage.clear()
  })

  it('initializes language from URL query parameters if valid', () => {
    // Set query param
    window.history.pushState({}, '', '/?lang=es')

    const { getByTestId } = render(
      <LanguageProvider>
        <TestComponent />
      </LanguageProvider>
    )

    expect(getByTestId('lang-val').textContent).toBe('es')
    expect(document.documentElement.lang).toBe('es')
  })

  it('updates metadata head tags on language change', () => {
    const { getByTestId } = render(
      <LanguageProvider>
        <TestComponent />
      </LanguageProvider>
    )

    // Switch to English
    const btn = getByTestId('change-btn')
    fireEvent.click(btn)

    expect(getByTestId('lang-val').textContent).toBe('en')
    expect(document.title).toBe("FindYourLaptop - Find the Perfect Laptop with AI")

    // Check meta description
    const descMeta = document.querySelector('meta[name="description"]')
    expect(descMeta?.getAttribute('content')).toContain('Use our intelligent AI-based semantic search')

    // Check OG tags
    const ogTitle = document.querySelector('meta[property="og:title"]')
    expect(ogTitle?.getAttribute('content')).toBe("FindYourLaptop - Find the Perfect Laptop with AI")

    // Check hreflang alternates
    const alternates = Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]'))
    const hreflangs = alternates.map(el => el.getAttribute('hreflang'))
    expect(hreflangs).toContain('en')
    expect(hreflangs).toContain('it')
    expect(hreflangs).toContain('x-default')
  })

  it('injects dynamic FAQPage structured data matching active language', () => {
    render(
      <LanguageProvider>
        <SEOContent />
      </LanguageProvider>
    )

    const faqScript = document.getElementById('faq-jsonld') as HTMLScriptElement
    expect(faqScript).toBeInTheDocument()
    expect(faqScript.type).toBe('application/ld+json')

    const data = JSON.parse(faqScript.textContent || '{}')
    expect(data['@type']).toBe('FAQPage')
    expect(data.mainEntity.length).toBeGreaterThan(0)
    // Check if it matches Italian questions (default)
    expect(data.mainEntity[0].name).toBe("Come funziona la ricerca di portatili basata su IA?")
  })
})
