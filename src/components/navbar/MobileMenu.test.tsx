import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MobileMenu } from './MobileMenu'

let pathname: string
let desktopQuery: EventTarget

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn() }),
}))

describe('MobileMenu', () => {
  beforeEach(() => {
    pathname = '/film/x'
    desktopQuery = new EventTarget()
    vi.stubGlobal('matchMedia', (query: string) =>
      query === '(min-width: 768px)' ? desktopQuery : new EventTarget(),
    )
  })

  afterEach(() => vi.unstubAllGlobals())

  it('opens on click and shows both section links', async () => {
    render(<MobileMenu locale="tr" />)
    const button = screen.getByRole('button', { name: 'Menü' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Akımlar' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Koleksiyonlar' })).toBeVisible()
  })

  it('closes on Escape and returns focus to the button', async () => {
    render(<MobileMenu locale="tr" />)
    const button = screen.getByRole('button', { name: 'Menü' })
    await userEvent.click(button)
    screen.getByRole('link', { name: 'Akımlar' }).focus()
    await userEvent.keyboard('{Escape}')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
  })

  it('closes with the menu button and returns focus to it', async () => {
    render(<MobileMenu locale="tr" />)
    const button = screen.getByRole('button', { name: 'Menü' })
    await userEvent.click(button)
    const link = screen.getByRole('link', { name: 'Akımlar' })
    link.focus()
    fireEvent.click(button)
    expect(link).not.toBeInTheDocument()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
  })

  it('closes without returning focus when a link is activated', async () => {
    render(<MobileMenu locale="tr" />)
    const button = screen.getByRole('button', { name: 'Menü' })
    await userEvent.click(button)
    await userEvent.click(screen.getByRole('link', { name: 'Akımlar' }))
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).not.toHaveFocus()
  })

  it('closes without returning focus when the desktop breakpoint starts matching', async () => {
    render(<MobileMenu locale="tr" />)
    const button = screen.getByRole('button', { name: 'Menü' })
    await userEvent.click(button)
    const link = screen.getByRole('link', { name: 'Akımlar' })
    link.focus()
    act(() => {
      desktopQuery.dispatchEvent(Object.assign(new Event('change'), { matches: false }))
    })
    expect(link).toBeVisible()
    act(() => {
      desktopQuery.dispatchEvent(Object.assign(new Event('change'), { matches: true }))
    })
    expect(link).not.toBeInTheDocument()
    expect(button).not.toHaveFocus()
  })

  it('closes when navigation changes the pathname', async () => {
    const { rerender } = render(<MobileMenu locale="tr" />)
    const button = screen.getByRole('button', { name: 'Menü' })
    await userEvent.click(button)
    const link = screen.getByRole('link', { name: 'Akımlar' })
    link.focus()
    pathname = '/film/y'
    rerender(<MobileMenu locale="tr" />)
    expect(link).not.toBeInTheDocument()
    expect(button).not.toHaveFocus()
  })

  it('closes only on pointerdown outside the panel and toggle', async () => {
    render(<MobileMenu locale="tr" />)
    const button = screen.getByRole('button', { name: 'Menü' })
    await userEvent.click(button)
    const link = screen.getByRole('link', { name: 'Akımlar' })
    link.focus()
    fireEvent.pointerDown(link)
    fireEvent.pointerDown(button)
    expect(link).toBeVisible()
    fireEvent.pointerDown(document.body)
    expect(link).not.toBeInTheDocument()
    expect(button).not.toHaveFocus()
  })

  it('shows Arşiv large and the random film button above the language toggle', async () => {
    render(<MobileMenu locale="tr" />)
    await userEvent.click(screen.getByRole('button', { name: 'Menü' }))
    const archive = screen.getByRole('link', { name: 'Arşiv' })
    expect(archive).toHaveClass('text-[40px]')
    const random = screen.getByRole('button', { name: 'Rastgele film' })
    const toggle = screen.getByRole('link', { name: /İngilizce/ })
    const nostalgia = screen.getByRole('button', { name: 'Nostalji' })
    expect(
      random.compareDocumentPosition(nostalgia) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      nostalgia.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})
