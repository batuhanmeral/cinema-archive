// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('applies grayscale independently to the page and the view transition', () => {
  const css = readFileSync('app/globals.css', 'utf8')
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  const grayscaleSelectors = rules
    .filter(([, , declarations]) => /\bfilter:\s*grayscale\(1\)/.test(declarations!))
    .map(([, selector]) => selector!.trim())

  expect(grayscaleSelectors).toContain('html[data-nostalgia]')
  expect(grayscaleSelectors).toContain('html[data-nostalgia]::view-transition')
})
