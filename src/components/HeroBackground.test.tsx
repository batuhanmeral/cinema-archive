import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HeroBackground } from './HeroBackground'

describe('HeroBackground', () => {
  it('loads Perde images lazily with high priority while preserving existing preloads', () => {
    const { container, rerender } = render(
      <HeroBackground imagePath="/a.jpg" sizes="100vw" preload={false} />,
    )
    expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy')
    expect(container.querySelector('img')).toHaveAttribute('fetchpriority', 'high')
    rerender(<HeroBackground imagePath="/a.jpg" sizes="100vw" />)
    expect(container.querySelector('img')).not.toHaveAttribute('loading', 'lazy')
  })

  it('loads a non-preloaded image eagerly when asked', () => {
    const { container } = render(
      <HeroBackground imagePath="/a.jpg" sizes="100vw" preload={false} lazy={false} />,
    )
    expect(container.querySelector('img')).not.toHaveAttribute('loading', 'lazy')
    expect(container.querySelector('img')).toHaveAttribute('fetchpriority', 'high')
  })
})

it('places one vignette above the hero overlay', () => {
  const { container } = render(<HeroBackground imagePath={null} sizes="100vw" />)
  const layers = container.querySelectorAll('[data-nostalgia-layer="hero-vignette"]')
  expect(layers).toHaveLength(1)
  expect(layers[0]?.previousElementSibling).toHaveClass('bg-hall/72')
})

// Sahip isteği (2026-12-04): sahne seçilsin diye bulanıklık 5 px'ten 2 px'e indi.
it('blurs the poster only lightly so the scene stays recognisable', () => {
  const { container } = render(<HeroBackground imagePath="/a.jpg" sizes="100vw" />)
  expect(container.querySelector('img')).toHaveClass('blur-[2px]')
})
