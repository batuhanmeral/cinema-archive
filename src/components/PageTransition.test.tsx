import { render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { PageTransition } from './PageTransition'

function Probe({ onMount }: { onMount: () => void }) {
  useEffect(onMount, [onMount])
  return <p>içerik</p>
}

describe('PageTransition', () => {
  it('renders its children', () => {
    render(
      <PageTransition id="/film/x">
        <p>içerik</p>
      </PageTransition>,
    )
    expect(screen.getByText('içerik')).toBeInTheDocument()
  })

  it('remounts the page when the id changes', () => {
    const onMount = vi.fn()
    const { rerender } = render(
      <PageTransition id="/film/x">
        <Probe onMount={onMount} />
      </PageTransition>,
    )
    rerender(
      <PageTransition id="/film/y">
        <Probe onMount={onMount} />
      </PageTransition>,
    )
    expect(onMount).toHaveBeenCalledTimes(2)
  })

  it('keeps the page mounted when the id stays the same', () => {
    const onMount = vi.fn()
    const { rerender } = render(
      <PageTransition id="/film/x">
        <Probe onMount={onMount} />
      </PageTransition>,
    )
    rerender(
      <PageTransition id="/film/x">
        <Probe onMount={onMount} />
      </PageTransition>,
    )
    expect(onMount).toHaveBeenCalledTimes(1)
  })
})
