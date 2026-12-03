import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { NOSTALGIA_ATTR, NOSTALGIA_KEY } from '../store'
import { NostalgiaButton } from './NostalgiaButton'

afterEach(() => {
  document.documentElement.removeAttribute(NOSTALGIA_ATTR)
  window.localStorage.removeItem(NOSTALGIA_KEY)
})

it('toggles the pressed state and the page preference together', () => {
  render(<NostalgiaButton locale="tr" variant="bar" />)
  const button = screen.getByRole('button', { name: 'Nostalji', pressed: false })
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-pressed', 'true')
  expect(document.documentElement).toHaveAttribute(NOSTALGIA_ATTR)
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-pressed', 'false')
  expect(document.documentElement).not.toHaveAttribute(NOSTALGIA_ATTR)
})

it('updates the English menu button when another tab changes the preference', () => {
  render(<NostalgiaButton locale="en" variant="menu" />)
  const button = screen.getByRole('button', { name: 'Nostalgia', pressed: false })
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: NOSTALGIA_KEY, newValue: '1' }))
  })
  expect(button).toHaveAttribute('aria-pressed', 'true')
})
