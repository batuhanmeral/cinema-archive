import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PerdeFrameData } from '../view-model'
import { PerdeFrame } from './PerdeFrame'

const transitionTypes = vi.hoisted(() => vi.fn<(type: string) => void>())
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>()
  return {
    ...actual,
    addTransitionType: (type: string) => {
      transitionTypes(type)
      actual.addTransitionType(type)
    },
  }
})

const films = Array.from({ length: 16 }, (_, i) => ({
  href: `/film/film-${i + 1}`,
  title: `Film ${i + 1}`,
  caption: 'Director, 1960',
  overview: null,
  image: null,
}))
const frame: PerdeFrameData = {
  slot: 5,
  name: 'Fransız Yeni Dalgası',
  href: '/movement/french-new-wave',
  meta: '1958–1967 · Fransa · 16 film',
  films: films.slice(0, 1),
  total: 16,
  dataUrl: '/home-data/perde-tr-french-new-wave.json',
}
const counterText = (expected: string) => (_text: string, element: Element | null) =>
  element?.tagName === 'SPAN' && element.textContent === expected

const response = (body: unknown = films) =>
  new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response()))
  vi.stubGlobal(
    'PointerEvent',
    class extends MouseEvent {
      readonly pointerType: string

      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init)
        this.pointerType = init.pointerType ?? ''
      }
    },
  )
})
afterEach(() => {
  transitionTypes.mockClear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function renderFrame() {
  const view = render(<PerdeFrame frame={frame} locale="tr" />)
  return { ...view, root: view.container.querySelector<HTMLElement>('[data-perde-slot]')! }
}

// İlk basış listeyi yükler; sonraki basışlar yüklü listede gezinir.
async function renderLoadedFrame() {
  const view = renderFrame()
  fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
  await screen.findByText(counterText('2 / 16'))
  fireEvent.click(screen.getByRole('button', { name: 'Önceki film' }))
  expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
  transitionTypes.mockClear()
  return view
}

describe('PerdeFrame', () => {
  it('offers the exhibition from the weekly frame', () => {
    renderFrame()
    expect(screen.getByRole('button', { name: 'Sergiye gir' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    )
  })
  it('renders linked movement and initial film without empty overview or image', () => {
    const { container, root } = renderFrame()
    expect(root).toHaveAttribute('data-perde-slot', 'w5')
    expect(screen.getByRole('link', { name: frame.name })).toHaveAttribute('href', frame.href)
    expect(screen.getByRole('link', { name: 'Film 1' })).toHaveAttribute('href', '/film/film-1')
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
    expect(screen.queryByText('Akıma git')).not.toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('[data-overview]')).toBeNull()
    expect(container.querySelector('[aria-live]')).toHaveAttribute('aria-live', 'polite')
    expect(container.querySelector('[aria-live]')).toHaveAttribute('aria-atomic', 'true')
    expect(screen.getByText('Diğer filmler için kaydır')).toHaveClass('md:hidden')
    expect(screen.getByRole('button', { name: 'Sonraki film' })).toHaveClass('hidden', 'md:grid')
  })
  it('keeps the overview outside the film announcements', () => {
    const overviewText = 'Filmin özeti'
    const { container } = render(
      <PerdeFrame
        frame={{ ...frame, films: [{ ...films[0]!, overview: overviewText }] }}
        locale="tr"
      />,
    )
    const overview = screen.getByText(overviewText)
    const liveRegion = container.querySelector('[aria-live]')!
    expect(overview).toBeVisible()
    expect(liveRegion).not.toContainElement(overview)
    expect(liveRegion).toHaveTextContent('Film 1')
    expect(liveRegion).toHaveTextContent('Director, 1960')
    expect(liveRegion).toHaveTextContent('1 / 16')
  })
  it('loads once, advances, wraps backwards and keeps every film reachable', async () => {
    renderFrame()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    await screen.findByText(counterText('2 / 16'))
    fireEvent.click(screen.getByRole('button', { name: 'Önceki film' }))
    fireEvent.click(screen.getByRole('button', { name: 'Önceki film' }))
    expect(screen.getByText(counterText('16 / 16'))).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('queues three rapid presses behind a single request', async () => {
    let resolve!: (value: ReturnType<typeof response>) => void
    vi.mocked(fetch).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }) as Promise<Response>,
    )
    renderFrame()
    const next = screen.getByRole('button', { name: 'Sonraki film' })
    fireEvent.click(next)
    fireEvent.click(next)
    fireEvent.click(next)
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () => {
      resolve(response())
    })
    expect(screen.getByText(counterText('4 / 16'))).toBeInTheDocument()
  })
  it.each(['network', 'http', 'invalid', 'short'])(
    'keeps the initial film on %s failure',
    async (kind) => {
      if (kind === 'network') vi.mocked(fetch).mockRejectedValue(new Error('offline'))
      else
        vi.mocked(fetch).mockResolvedValue(
          kind === 'http'
            ? new Response(null, { status: 503 })
            : (response(kind === 'invalid' ? [{ bad: 1 }] : films.slice(0, 2)) as Response),
        )
      const { container } = renderFrame()
      fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
      await act(async () => {})
      expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
      expect(container.textContent).not.toContain('undefined')
    },
  )
  it('handles arrow keys on the frame but ignores links', async () => {
    const { root } = renderFrame()
    fireEvent.keyDown(root, { key: 'ArrowRight' })
    await screen.findByText(counterText('2 / 16'))
    fireEvent.keyDown(screen.getByRole('link', { name: 'Film 2' }), { key: 'ArrowRight' })
    expect(screen.getByText(counterText('2 / 16'))).toBeInTheDocument()
    fireEvent.keyDown(root, { key: 'ArrowLeft' })
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
  })
  it('advances after a horizontal touch swipe', async () => {
    const { root } = renderFrame()
    fireEvent.pointerDown(root, { pointerType: 'touch', clientX: 160, clientY: 60 })
    fireEvent.pointerUp(root, { pointerType: 'touch', clientX: 100, clientY: 65 })
    await screen.findByText(counterText('2 / 16'))
  })
  it('keeps the current film when the mouse is dragged horizontally', async () => {
    const { root } = renderFrame()
    await act(async () => {
      fireEvent.pointerDown(root, { pointerType: 'mouse', clientX: 160, clientY: 60 })
      fireEvent.pointerUp(root, { pointerType: 'mouse', clientX: 100, clientY: 65 })
    })
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('never advances automatically and does not load a hidden frame on idle', async () => {
    vi.useFakeTimers()
    const { root } = renderFrame()
    Object.defineProperty(root, 'checkVisibility', { value: () => false })
    await act(async () => {
      vi.advanceTimersByTime(15000)
    })
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('loads a visible frame on idle without changing its film', async () => {
    vi.useFakeTimers()
    const { root } = renderFrame()
    Object.defineProperty(root, 'checkVisibility', { value: () => true })
    await act(async () => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(frame.dataUrl)
    vi.useRealTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    await waitFor(() => expect(screen.getByText(counterText('2 / 16'))).toBeInTheDocument())
  })

  it('wipes forward on next and backward on previous', async () => {
    await renderLoadedFrame()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    expect(transitionTypes).toHaveBeenLastCalledWith('perde-next')
    expect(screen.getByText(counterText('2 / 16'))).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Önceki film' }))
    expect(transitionTypes).toHaveBeenLastCalledWith('perde-prev')
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
  })
  it('types each of three quick presses and keeps focus on the arrow', async () => {
    await renderLoadedFrame()
    const next = screen.getByRole('button', { name: 'Sonraki film' })
    next.focus()
    fireEvent.click(next)
    fireEvent.click(next)
    fireEvent.click(next)
    expect(screen.getByText(counterText('4 / 16'))).toBeInTheDocument()
    expect(transitionTypes.mock.calls).toEqual([['perde-next'], ['perde-next'], ['perde-next']])
    expect(document.activeElement).toBe(next)
  })
  it('types arrow keys and swipes by direction', async () => {
    const { root } = await renderLoadedFrame()
    fireEvent.keyDown(root, { key: 'ArrowLeft' })
    expect(transitionTypes).toHaveBeenLastCalledWith('perde-prev')
    fireEvent.pointerDown(root, { pointerType: 'touch', clientX: 160, clientY: 60 })
    fireEvent.pointerUp(root, { pointerType: 'touch', clientX: 100, clientY: 65 })
    expect(transitionTypes).toHaveBeenLastCalledWith('perde-next')
  })
  it('keeps the same arrow and backdrop nodes across a change', async () => {
    const { root } = await renderLoadedFrame()
    const next = screen.getByRole('button', { name: 'Sonraki film' })
    const backdrop = root.firstElementChild
    fireEvent.click(next)
    expect(screen.getByRole('button', { name: 'Sonraki film' })).toBe(next)
    expect(root.firstElementChild).toBe(backdrop)
  })
  it('loads the backdrops eagerly once the films are loaded', async () => {
    vi.mocked(fetch).mockResolvedValue(
      response(films.map((film, i) => ({ ...film, image: `/still-${i + 1}.jpg` }))),
    )
    const { container } = render(
      <PerdeFrame
        frame={{ ...frame, films: [{ ...films[0]!, image: '/still-1.jpg' }] }}
        locale="tr"
      />,
    )
    expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy')
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    await screen.findByText(counterText('2 / 16'))
    expect(container.querySelector('img')).not.toHaveAttribute('loading', 'lazy')
  })
  it('preloads the neighbouring backdrops once the films are loaded', async () => {
    vi.mocked(fetch).mockResolvedValue(
      response(films.map((film, i) => ({ ...film, image: `/still-${i + 1}.jpg` }))),
    )
    const { container } = render(
      <PerdeFrame
        frame={{ ...frame, films: [{ ...films[0]!, image: '/still-1.jpg' }] }}
        locale="tr"
      />,
    )
    expect(container.querySelector('[data-perde-preload]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    await screen.findByText(counterText('2 / 16'))
    const preload = container.querySelector('[data-perde-preload]')!
    expect(preload).toHaveAttribute('hidden')
    const sources = [...preload.querySelectorAll('img')].map((img) => img.getAttribute('src'))
    expect(sources).toEqual([
      expect.stringContaining('still-1.jpg'),
      expect.stringContaining('still-3.jpg'),
    ])
    expect(preload.querySelector('img[loading="lazy"]')).toBeNull()
  })
  it('finishes a running wipe before the next one starts', async () => {
    await renderLoadedFrame()
    const running = [
      { effect: { pseudoElement: '::view-transition-new(_t_1_)' }, finish: vi.fn() },
      { effect: { pseudoElement: null }, finish: vi.fn() },
    ]
    Object.defineProperty(document, 'getAnimations', {
      value: () => running,
      configurable: true,
    })
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
      expect(running[0]!.finish).toHaveBeenCalledTimes(1)
      expect(running[1]!.finish).not.toHaveBeenCalled()
    } finally {
      delete (document as { getAnimations?: unknown }).getAnimations
    }
  })
  it('wipes once with the net direction when a press waited for the films', async () => {
    let resolve!: (value: ReturnType<typeof response>) => void
    vi.mocked(fetch).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }) as Promise<Response>,
    )
    renderFrame()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    expect(transitionTypes).not.toHaveBeenCalled()
    await act(async () => {
      resolve(response())
    })
    expect(screen.getByText(counterText('2 / 16'))).toBeInTheDocument()
    expect(transitionTypes.mock.calls).toEqual([['perde-next']])
  })
  it('does not type the change when the waiting presses cancel out', async () => {
    let resolve!: (value: ReturnType<typeof response>) => void
    vi.mocked(fetch).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }) as Promise<Response>,
    )
    renderFrame()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki film' }))
    fireEvent.click(screen.getByRole('button', { name: 'Önceki film' }))
    await act(async () => {
      resolve(response())
    })
    expect(screen.getByText(counterText('1 / 16'))).toBeInTheDocument()
    expect(transitionTypes).not.toHaveBeenCalled()
  })
})
