import { expect, test } from '@playwright/test'

const FILM = '/film/stalker-1979'
// Hero'nun altındaki ilk blok: film sayfasında "Oyuncular" başlığı.
const firstBlockBelowHero = '#content > :nth-child(2) > :first-child'

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Hover and the fold are checked on desktop')
})

test('blocks below the hero rise into view as the page scrolls', async ({ page }) => {
  await page.goto(FILM)
  const block = page.locator(firstBlockBelowHero)
  await expect(block).toHaveAttribute('data-reveal', 'hidden')
  await expect(block).toHaveCSS('opacity', '0')
  // Sahip, 2026-12-05: belirme 800 ms'den 500 ms'ye hızlandı.
  await expect(block).toHaveCSS('transition-duration', '0.5s, 0.5s')
  await block.scrollIntoViewIfNeeded()
  await page.mouse.wheel(0, 200)
  await expect(block).toHaveCSS('opacity', '1')
  await expect(block).not.toHaveAttribute('data-reveal')
})

test('nothing on the first screen is hidden', async ({ page }) => {
  for (const path of ['/', '/movements', '/en/collections', FILM]) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const hiddenOnScreen = await page.evaluate(
      () =>
        [...document.querySelectorAll('[data-reveal="hidden"]')].filter(
          (el) => el.getBoundingClientRect().top < window.innerHeight,
        ).length,
    )
    expect(hiddenOnScreen, path).toBe(0)
  }
})

test('reduced motion shows every block at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(FILM)
  await page.waitForLoadState('networkidle')
  await expect(page.locator('[data-reveal]')).toHaveCount(0)
})

test('a poster lifts and gets an accent frame on hover', async ({ page }) => {
  await page.goto('/archive')
  const card = page.locator('#content .group.relative').first()
  await card.scrollIntoViewIfNeeded()
  await page.mouse.wheel(0, 100)
  const frame = card.locator('.aspect-2\\/3')
  await expect(frame).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)')
  await card.hover()
  await expect(frame).toHaveCSS('translate', '0px -8px')
  await expect(frame).toHaveCSS('outline-color', 'rgb(242, 181, 64)')
  await expect(frame).toHaveCSS('outline-width', '2px')
})
