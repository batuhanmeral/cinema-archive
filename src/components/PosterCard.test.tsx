import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PosterCard } from './PosterCard'

const props = { href: '/film/a', posterPath: '/a.jpg', title: 'A', caption: 'B, 1960' }

describe('PosterCard', () => {
  it('keeps the rail sizes by default and accepts grid sizes', () => {
    const { container, rerender } = render(<PosterCard {...props} />)
    expect(container.querySelector('img')).toHaveAttribute(
      'sizes',
      '(max-width: 767px) 120px, 156px',
    )
    rerender(<PosterCard {...props} sizes="50vw" />)
    expect(container.querySelector('img')).toHaveAttribute('sizes', '50vw')
  })
})

// Sahip isteği (2026-12-04): üzerine gelince ya da klavyeyle odaklanınca afiş kalkar, sarı çerçeve çıkar.
it('lifts the poster and frames it in the accent colour on hover or focus', () => {
  const { container, rerender } = render(<PosterCard {...props} />)
  const frames = () => container.querySelector('.aspect-2\\/3')!
  for (const poster of ['/a.jpg', null]) {
    rerender(<PosterCard {...props} posterPath={poster} />)
    expect(frames()).toHaveClass(
      // Sahip, 2026-12-05: çerçeve 1 px'ten 2 px'e kalınlaştı.
      'outline-2',
      'group-hover:outline-accent',
      'group-focus-within:outline-accent',
      'motion-safe:group-hover:-translate-y-2',
      'motion-safe:group-focus-within:-translate-y-2',
    )
  }
})
