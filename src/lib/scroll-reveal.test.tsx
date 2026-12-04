import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startScrollReveal } from './scroll-reveal'

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void
let callback: Callback
let options: IntersectionObserverInit | undefined
const observed: Element[] = []

class FakeObserver {
  constructor(cb: Callback, init?: IntersectionObserverInit) {
    callback = cb
    options = init
  }
  observe = (el: Element) => observed.push(el)
  unobserve = vi.fn()
  disconnect = vi.fn()
}

function page(tops: number[]) {
  document.body.innerHTML = `<main id="content"><section><h1>Hero</h1></section>${tops
    .map((_, i) => `<section><div id="b${i}"></div></section>`)
    .join('')}</main>`
  tops.forEach((top, i) => {
    document.getElementById(`b${i}`)!.getBoundingClientRect = () => ({ top }) as DOMRect
  })
}

function setReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce') }))
}

beforeEach(() => {
  observed.length = 0
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  vi.stubGlobal('innerHeight', 800)
  setReducedMotion(false)
})
afterEach(() => vi.unstubAllGlobals())

describe('startScrollReveal', () => {
  it('hides only the blocks below the fold and leaves the hero alone', () => {
    page([300, 900, 2000])
    startScrollReveal()
    expect(document.getElementById('b0')).not.toHaveAttribute('data-reveal')
    expect(document.getElementById('b1')).toHaveAttribute('data-reveal', 'hidden')
    expect(document.getElementById('b2')).toHaveAttribute('data-reveal', 'hidden')
    expect(document.querySelector('h1')).not.toHaveAttribute('data-reveal')
    expect(observed.map((el) => el.id)).toEqual(['b1', 'b2'])
  })

  it('shows a block once its top enters the lower part of the viewport, whatever its height', () => {
    page([900])
    startScrollReveal()
    // Eşik 0: çok uzun bir blok da tetiklenir; üst kenarı ekranın alt %10'unu geçince.
    expect(options).toEqual({ threshold: 0, rootMargin: '0px 0px -10% 0px' })
    const block = document.getElementById('b0')!
    callback([{ target: block, isIntersecting: false }])
    expect(block).toHaveAttribute('data-reveal', 'hidden')
    callback([{ target: block, isIntersecting: true }])
    expect(block).toHaveAttribute('data-reveal', 'in')
    block.dispatchEvent(new Event('transitionend'))
    expect(block).not.toHaveAttribute('data-reveal')
  })

  it('does nothing when the visitor prefers reduced motion', () => {
    setReducedMotion(true)
    page([900])
    startScrollReveal()
    expect(document.getElementById('b0')).not.toHaveAttribute('data-reveal')
    expect(observed).toEqual([])
  })

  it('shows everything again when the page changes', () => {
    page([900, 1500])
    const stop = startScrollReveal()
    stop()
    expect(document.querySelectorAll('[data-reveal]')).toHaveLength(0)
  })
})
