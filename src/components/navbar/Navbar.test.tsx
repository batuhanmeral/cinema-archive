import type { ComponentProps } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Navbar } from './Navbar'

vi.mock('next/link', () => ({
  default: ({ prefetch, children, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => (
    <a {...props} data-prefetch={prefetch === false ? 'off' : undefined}>
      {children}
    </a>
  ),
}))

const navigation = vi.hoisted(() => ({ pathname: '/film/x' }))

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/features/search/load', () => ({ loadSearchData: () => new Promise(() => {}) }))

async function renderNavbar(locale: 'tr' | 'en') {
  render(<Navbar locale={locale} />)
  // İlk ölçüm requestAnimationFrame ile yapılır.
  await act(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))))
  return screen.getByRole('banner')
}

describe('Navbar', () => {
  beforeEach(() => {
    navigation.pathname = '/film/x'
  })

  it.each([
    '/movements',
    '/collections/',
    '/directors',
    '/en/movements/',
    '/en/collections',
    '/en/directors/',
  ])('is solid from the top on %s', async (pathname) => {
    navigation.pathname = pathname
    const header = await renderNavbar(pathname.startsWith('/en') ? 'en' : 'tr')
    expect(header).toHaveClass('bg-hall')
  })

  it('is transparent over the hero on a film page', async () => {
    const header = await renderNavbar('tr')
    expect(header).not.toHaveClass('bg-hall')
  })
})

it('prefetches the home link', async () => {
  await renderNavbar('tr')
  expect(screen.getByRole('link', { name: /Sinema Arşivi.*Ana sayfa/ })).not.toHaveAttribute(
    'data-prefetch',
    'off',
  )
})

it('marks itself hidden while scrolled away so sticky bars can move up', async () => {
  const header = await renderNavbar('tr')
  expect(header).not.toHaveAttribute('data-hidden')
  const scrollTo = (y: number) =>
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
      window.dispatchEvent(new Event('scroll'))
    })
  scrollTo(400)
  expect(header).toHaveAttribute('data-hidden')
  scrollTo(300)
  expect(header).not.toHaveAttribute('data-hidden')
  scrollTo(0)
})

describe('Navbar search', () => {
  it('shows the full box from lg and the lens button below it', async () => {
    await renderNavbar('tr')
    const box = screen.getByRole('combobox', { name: 'Sitede ara' })
    expect(box.closest('.lg\\:block')).not.toBeNull()
    const lens = screen.getByRole('button', { name: 'Aramayı aç' })
    expect(lens.closest('.lg\\:hidden')).not.toBeNull()
  })

  it('never keeps the menu and the search panel open together', async () => {
    const user = userEvent.setup()
    await renderNavbar('tr')
    const lens = screen.getByRole('button', { name: 'Aramayı aç' })
    const menu = screen.getByRole('button', { name: 'Menü' })
    await user.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'true')
    await user.click(lens)
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    const close = screen.getByRole('button', { name: 'Aramayı kapat' })
    expect(close).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('combobox')).toHaveLength(2)
    expect(screen.getAllByRole('combobox')[1]).toHaveFocus()
    await user.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Aramayı aç' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
  })

  it('closes the search panel on Esc and returns focus to the lens', async () => {
    const user = userEvent.setup()
    await renderNavbar('tr')
    await user.click(screen.getByRole('button', { name: 'Aramayı aç' }))
    await user.keyboard('{Escape}')
    const lens = screen.getByRole('button', { name: 'Aramayı aç' })
    expect(lens).toHaveAttribute('aria-expanded', 'false')
    expect(lens).toHaveFocus()
  })
})

it('places nostalgia between random film and the language toggle', async () => {
  await renderNavbar('tr')
  const controls = [
    screen.getByRole('link', { name: 'Arşiv' }),
    screen.getByRole('button', { name: 'Rastgele film' }),
    screen.getByRole('button', { name: 'Nostalji' }),
    screen.getByRole('link', { name: /İngilizce/ }),
  ]
  controls.slice(1).forEach((control, i) => {
    expect(
      controls[i]!.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})

it('names the header for view transitions so it stays put between pages', async () => {
  const header = await renderNavbar('tr')
  expect(header.style.viewTransitionName).toBe('site-header')
})

// Sahip isteği (2026-12-04): navbar öğeleri ve logo Big Shoulders, normal yazım (seçenek B).
it('sets the wordmark and the bar items in the display face', async () => {
  await renderNavbar('en')
  const bar = screen.getByRole('link', { name: 'Movements' }).closest('.nav-label')
  expect(bar).not.toBeNull()
  for (const name of ['Random film', 'Nostalgia']) {
    expect(bar).toContainElement(screen.getAllByRole('button', { name })[0]!)
  }
  expect(screen.getByText('Sinema Arşivi')).toHaveClass('wordmark')
})

it('marks the wordmark as Turkish on English pages', async () => {
  await renderNavbar('en')
  expect(screen.getByText('Sinema Arşivi')).toHaveAttribute('lang', 'tr')
})
