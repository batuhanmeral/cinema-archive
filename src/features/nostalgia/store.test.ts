// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import {
  isNostalgiaOn,
  NOSTALGIA_ATTR,
  NOSTALGIA_KEY,
  setNostalgia,
  subscribeNostalgia,
} from './store'

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.removeAttribute(NOSTALGIA_ATTR)
  window.localStorage.clear()
})

it('sets and removes the page attribute and the stored preference', () => {
  expect(isNostalgiaOn()).toBe(false)
  setNostalgia(true)
  expect(document.documentElement.getAttribute(NOSTALGIA_ATTR)).toBe('')
  expect(window.localStorage.getItem(NOSTALGIA_KEY)).toBe('1')
  setNostalgia(false)
  expect(document.documentElement.hasAttribute(NOSTALGIA_ATTR)).toBe(false)
  expect(window.localStorage.getItem(NOSTALGIA_KEY)).toBeNull()
})

it.each(['access', 'write', 'unavailable'])(
  'toggles the page with %s storage failure',
  (failure) => {
    const blocked = () => {
      throw new Error('Storage blocked')
    }
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)
    const root = document.createElement('html')
    const env = {
      root,
      storage: () => {
        if (failure === 'access') return blocked()
        return failure === 'unavailable' ? null : window.localStorage
      },
    }
    setNostalgia(true, env)
    expect(root.hasAttribute(NOSTALGIA_ATTR)).toBe(true)
    expect(isNostalgiaOn(env)).toBe(true)
    setNostalgia(false, env)
    expect(isNostalgiaOn(env)).toBe(false)
  },
)

it('notifies local and cross-tab subscribers after applying the preference', () => {
  const states: boolean[] = []
  const unsubscribe = subscribeNostalgia(() => states.push(isNostalgiaOn()))
  const send = (key: string, newValue: string | null) =>
    window.dispatchEvent(new StorageEvent('storage', { key, newValue }))
  try {
    send('other-key', '1')
    expect(isNostalgiaOn()).toBe(false)
    send(NOSTALGIA_KEY, '1')
    send(NOSTALGIA_KEY, null)
    setNostalgia(true)
    setNostalgia(false)
    expect(states).toEqual([true, false, true, false])
  } finally {
    unsubscribe()
  }
  send(NOSTALGIA_KEY, '1')
  expect(isNostalgiaOn()).toBe(false)
  setNostalgia(true)
  expect(states).toHaveLength(4)
})
