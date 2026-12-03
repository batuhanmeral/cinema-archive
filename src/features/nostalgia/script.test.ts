// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { NOSTALGIA_SCRIPT } from './script'
import { NOSTALGIA_ATTR, NOSTALGIA_KEY } from './store'

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.removeAttribute(NOSTALGIA_ATTR)
  window.localStorage.clear()
})

it.each([
  ['1', true],
  [null, false],
  ['0', false],
] as const)('restores preference %s before paint', (value, enabled) => {
  if (value !== null) window.localStorage.setItem(NOSTALGIA_KEY, value)
  new Function(NOSTALGIA_SCRIPT)()
  expect(document.documentElement.hasAttribute(NOSTALGIA_ATTR)).toBe(enabled)
})

it('leaves the page usable when storage reads throw', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Storage blocked')
  })
  new Function(NOSTALGIA_SCRIPT)()
  expect(document.documentElement.hasAttribute(NOSTALGIA_ATTR)).toBe(false)
})

it('emits the fixed inline script', () => {
  expect(NOSTALGIA_SCRIPT).toMatchInlineSnapshot(
    `"try{if(localStorage.getItem('sinemaarsivi:nostalgia')==='1')document.documentElement.setAttribute('data-nostalgia','')}catch(e){}"`,
  )
})
