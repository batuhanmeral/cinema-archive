import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DirectorsPage } from './DirectorsPage'

const cards = Array.from({ length: 1856 }, (_, i) => ({
  name: `Director ${i}`,
  href: `/person/director-${i}`,
  profilePath: null,
  note: '1 film',
}))

describe('DirectorsPage', () => {
  it('shows the heading, the localized count and the first 48 cards', () => {
    render(<DirectorsPage locale="tr" cards={cards} dataUrl="/directors-data/tr.json" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Yönetmenler' })).toBeInTheDocument()
    expect(screen.getByText('1.856 yönetmen')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(48)
    expect(screen.getByRole('button', { name: 'Daha fazla göster' })).toBeInTheDocument()
  })
  it('uses English number format and copy', () => {
    render(<DirectorsPage locale="en" cards={cards} dataUrl="/directors-data/en.json" />)
    expect(screen.getByText('1,856 directors')).toBeInTheDocument()
  })
})
