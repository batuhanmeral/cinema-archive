import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CollectionHero } from './CollectionHero'
import type { CollectionView } from '../view-model'

const base: CollectionView = {
  name: 'Giallo',
  meta: '1963–1971 · 3 film',
  heroImage: null,
  tileImage: null,
  description: null,
  rows: [],
  others: [],
}

describe('CollectionHero', () => {
  it('shows the description under the meta line', () => {
    render(<CollectionHero view={{ ...base, description: 'Kısa açıklama.' }} />)
    const description = screen.getByText('Kısa açıklama.')
    expect(description.previousElementSibling).toHaveTextContent('1963–1971 · 3 film')
  })

  it('renders no description element without one', () => {
    render(<CollectionHero view={base} />)
    expect(screen.queryByText('Kısa açıklama.')).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: 'Giallo' })).toBeVisible()
  })
})
