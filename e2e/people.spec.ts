import { expect, type Page, test } from '@playwright/test'

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
}

test('a person page keeps its hero, index, films and similar directors in both languages', async ({
  page,
}, testInfo) => {
  await page.goto('/person/jean-luc-godard')
  const main = page.getByRole('main')
  for (const locale of ['tr', 'en']) {
    const tr = locale === 'tr'
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Jean-Luc Godard')
    await expect(main.locator('dl')).toContainText(tr ? '3 Aralık 1930' : '3 December 1930')
    await expect(
      main.getByRole('heading', { name: tr ? 'Hakkında' : 'About', exact: true }),
    ).toBeVisible()
    await expect(
      main.getByRole('heading', { name: tr ? 'Filmleri' : 'Films', exact: true }),
    ).toBeVisible()
    await expect(
      main.getByRole('heading', { name: tr ? 'Benzer yönetmenler' : 'Similar directors' }),
    ).toBeVisible()
    await expect(main.locator('li h2 a[href$="/film/breathless-1960"]')).toBeVisible()
    await expect(
      main
        .getByRole('region', { name: tr ? 'Benzer yönetmenler' : 'Similar directors' })
        .getByRole('link')
        .first(),
    ).toBeVisible()
    await expectNoOverflow(page)
    if (tr) {
      if (testInfo.project.name === 'mobile')
        await page.getByRole('button', { name: 'Menü' }).click()
      await page.getByRole('link', { name: /İngilizce sürüme geç/ }).click()
      await expect(page).toHaveURL(/\/en\/person\/jean-luc-godard$/)
    }
  }
})

test('a cast credit opens a person page without a biography', async ({ page }) => {
  await page.goto('/film/breathless-1960')
  await page.locator('main a[href="/person/jean-paul-belmondo"]').first().click()
  await expect(page).toHaveURL(/\/person\/jean-paul-belmondo$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jean-Paul Belmondo')
  await expect(page.getByRole('heading', { name: 'Hakkında', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Filmleri', exact: true })).toBeVisible()
})

test('show more reaches every director once in the published order', async ({ page, request }) => {
  test.setTimeout(120_000)
  const response = await request.get('/directors-data/tr.json')
  expect(response.ok()).toBe(true)
  const directors: { href: string }[] = await response.json()
  const expected = directors.map(({ href }) => href)
  expect(new Set(expected).size).toBe(expected.length)
  await page.goto('/directors')
  const links = page.locator('main li a[href^="/person/"]')
  await expect(links).toHaveCount(48)
  const more = page.getByRole('button', { name: 'Daha fazla göster' })
  for (let shown = 48; shown < expected.length; shown += 48) {
    await more.click()
    await expect(links).toHaveCount(Math.min(shown + 48, expected.length))
  }
  await expect(more).toHaveCount(0)
  expect(
    await links.evaluateAll((items) => items.map((item) => item.getAttribute('href'))),
  ).toEqual(expected)
  await expectNoOverflow(page)
})
