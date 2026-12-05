import { expect, test } from '@playwright/test'

for (const locale of ['tr', 'en'] as const) {
  test(`visits the weekly poster gallery in ${locale}`, async ({ page }) => {
    await page.goto(locale === 'tr' ? '/' : '/en', { waitUntil: 'domcontentloaded' })
    const enter = page.getByRole('button', {
      name: locale === 'tr' ? 'Sergiye gir' : 'Enter exhibition',
    })
    const gallery = page.getByRole('dialog')
    // domcontentloaded hidrasyondan önce gelir; ilk tıklama boşa gidebilir, galeri açılana dek yinelenir.
    await expect(async () => {
      await enter.click()
      await expect(gallery).toBeVisible({ timeout: 1000 })
    }).toPass()
    const heading = gallery.getByRole('heading', { level: 2 })
    const initial = await heading.innerText()
    const next = gallery.getByRole('button', {
      name: locale === 'tr' ? 'Sonraki film' : 'Next film',
    })
    await expect(next).toBeEnabled()
    await page.keyboard.press('ArrowRight')
    await expect(heading).not.toHaveText(initial)
    const selected = await heading.innerText()
    await gallery
      .getByRole('button', { name: locale === 'tr' ? 'Afişi incele' : 'Inspect poster' })
      .first()
      .click()
    await expect(gallery.getByRole('link')).toHaveAttribute('href', /\/film\//)
    await page.keyboard.press('Escape')
    await expect(heading).toHaveText(selected)
    await expect(gallery.getByRole('link')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(gallery).toHaveCount(0)
    await expect(enter).toBeFocused()
  })
}

test('recovers a missing film list and navigates the wall by touch', async ({ page }) => {
  await page.route('**/home-data/perde-*.json', (route) => route.abort())
  // Let the home frame finish its idle request before testing the manual retry.
  const idleFailure = page.waitForEvent('requestfailed', (request) =>
    request.url().includes('/home-data/perde-'),
  )
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await idleFailure
  await page.getByRole('button', { name: 'Sergiye gir' }).click()
  const gallery = page.getByRole('dialog')
  const heading = gallery.getByRole('heading', { level: 2 })
  const initial = await heading.innerText()
  const retry = gallery.getByRole('button', { name: 'Afişleri yeniden yükle' })
  await expect(retry).toBeVisible()
  await page.unroute('**/home-data/perde-*.json')
  await retry.click()
  await expect(gallery.getByRole('button', { name: 'Sonraki film' })).toBeEnabled()
  const poster = gallery.getByRole('button', { name: 'Afişi incele' }).first()
  const box = (await poster.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  for (const [type, delta] of [
    ['touchStart', 0],
    ['touchMove', 32],
    ['touchMove', 64],
  ] as const) {
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x: x - delta, y }] })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(gallery.getByText(/^02 \/ \d+$/)).toBeVisible()
  await expect(heading).not.toHaveText(initial)
  await expect(poster).toHaveAttribute('aria-expanded', 'false')
})
