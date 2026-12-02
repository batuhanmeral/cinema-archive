import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DirectorGrid } from './DirectorGrid'

const all = Array.from({ length: 100 }, (_, i) => ({
  name: `Director ${i}`,
  href: `/person/director-${i}`,
  profilePath: null,
  note: '1 film',
}))

afterEach(() => vi.unstubAllGlobals())

describe('DirectorGrid', () => {
  it('prioritizes the two portraits in the first mobile row', () => {
    const initial = all
      .slice(0, 3)
      .map((card, i) => ({ ...card, profilePath: `/director-${i}.jpg` }))
    const { container } = render(
      <DirectorGrid initial={initial} total={3} url="/x.json" locale="tr" />,
    )

    const [first, second, third] = container.querySelectorAll('img')
    expect(first).toHaveAttribute('loading', 'eager')
    expect(first).toHaveAttribute('fetchpriority', 'high')
    expect(second).toHaveAttribute('loading', 'eager')
    expect(second).toHaveAttribute('fetchpriority', 'high')
    expect(third).toHaveAttribute('loading', 'lazy')
    expect(third).not.toHaveAttribute('fetchpriority')
  })

  it('shows 48, fetches once for more, then hides the button at the end', async () => {
    const fetchMock = vi.fn(async () => Response.json(all))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <DirectorGrid
        initial={all.slice(0, 48)}
        total={100}
        url="/directors-data/tr.json"
        locale="tr"
      />,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(48)
    fireEvent.click(screen.getByRole('button', { name: 'Daha fazla göster' }))
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(96))
    fireEvent.click(screen.getByRole('button', { name: 'Daha fazla göster' }))
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(100))
    expect(screen.queryByRole('button')).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps the button and retries after a failed fetch', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('x', { status: 500 }))
      .mockResolvedValueOnce(Response.json(all))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <DirectorGrid
        initial={all.slice(0, 48)}
        total={100}
        url="/directors-data/en.json"
        locale="en"
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(screen.getAllByRole('listitem')).toHaveLength(48)
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(96))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('hides the button when everything is already shown', () => {
    render(<DirectorGrid initial={all.slice(0, 10)} total={10} url="/x.json" locale="tr" />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
