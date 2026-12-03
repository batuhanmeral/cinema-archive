import { expect, type Page, test } from '@playwright/test'

async function toggle(page: Page) {
  const menu = page.getByRole('button', { name: 'Menü' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('button', { name: 'Nostalji' }).click()
  if ((await menu.isVisible()) && (await menu.getAttribute('aria-expanded')) === 'true') {
    await menu.click()
  }
}

// Sample the backdrop away from text. A coloured image fixture keeps the test independent of TMDB.
async function channelSpread(page: Page) {
  const image = await page.screenshot({ clip: { x: 42, y: 160, width: 1, height: 1 } })
  return page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(
      new Blob([Uint8Array.from(bytes)], { type: 'image/png' }),
    )
    const ctx = new OffscreenCanvas(1, 1).getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return Math.max(r!, g!, b!) - Math.min(r!, g!, b!)
  }, Array.from(image))
}

test('nostalgia colours, persistence and navbar scrolling', async ({ page, viewport }) => {
  await page.route('https://image.tmdb.org/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>',
    }),
  )
  await page.goto('/')
  await expect.poll(() => channelSpread(page)).toBeGreaterThan(2)
  await toggle(page)
  await expect.poll(() => channelSpread(page)).toBeLessThanOrEqual(2)
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      Object.defineProperty(window, 'nostalgiaAtLoad', {
        value: document.documentElement.hasAttribute('data-nostalgia'),
      })
    })
  })
  await page.reload()
  expect(await page.evaluate(() => Reflect.get(window, 'nostalgiaAtLoad'))).toBe(true)
  await expect.poll(() => channelSpread(page)).toBeLessThanOrEqual(2)
  if (viewport?.width === 360)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.locator('[data-perde-slot]:visible a[href^="/film/"]').first().click()
  await expect(page).toHaveURL(/\/film\//)
  await expect(page.locator('html')).toHaveAttribute('data-nostalgia', '')
  const header = page.getByRole('banner')
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }))
  await expect(header).toHaveAttribute('data-hidden', '')
  await page.evaluate(() => window.scrollBy({ top: -40, behavior: 'instant' }))
  await expect(header).not.toHaveAttribute('data-hidden', '')
  await page.goto('/')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('[data-nostalgia-grain]')).toHaveCSS('animation-name', 'none')
  await toggle(page)
  await expect.poll(() => channelSpread(page)).toBeGreaterThan(2)
})
