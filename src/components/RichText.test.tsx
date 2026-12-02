import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { parseBody, parseInlines } from '@/lib/texts/parse'
import { RichBlocks, RichInlines } from './RichText'

describe('RichText', () => {
  it('renders a film link for the locale without raw brackets', () => {
    const blocks = parseBody('Bkz. [Stalker](film:stalker-1979) ve devamı.', { headings: false })
    const { container } = render(<RichBlocks blocks={blocks} locale="en" />)
    expect(screen.getByRole('link', { name: 'Stalker' })).toHaveAttribute(
      'href',
      '/en/film/stalker-1979',
    )
    expect(container.textContent).toBe('Bkz. Stalker ve devamı.')
    expect(container.innerHTML).not.toContain('[')
  })

  it('resolves every target type', () => {
    const inlines = parseInlines('[a](film:f) [b](person:p) [c](movement:m) [d](collection:c)')
    render(<RichInlines inlines={inlines} locale="tr" />)
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/film/f',
      '/person/p',
      '/movement/m',
      '/collection/c',
    ])
  })

  it('renders headings as h2 and paragraphs as p', () => {
    const blocks = parseBody('## Doğuşu\n\nMetin.', { headings: true })
    const { container } = render(<RichBlocks blocks={blocks} locale="tr" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Doğuşu' })).toBeInTheDocument()
    expect(container.querySelectorAll('p')).toHaveLength(1)
  })
})
