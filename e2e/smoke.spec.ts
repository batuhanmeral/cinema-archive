import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { lockFileSchema } from '../pipeline/schemas'

// Dağıtım sonrası duman denetimi: yalnızca SMOKE_URL verilince koşar (CI'da atlanır).
// SMOKE_URL=https://sinemaarsivi.com pnpm exec playwright test e2e/smoke.spec.ts --project=desktop
// Üretim alan adı içindir: vercel.app önizlemeleri Vercel'in erişim korumasının ve kendi
// HSTS başlığının arkasındadır, başlık denetimi orada yanlış nedenle düşebilir.
const SMOKE_URL = process.env.SMOKE_URL
const PRODUCTION_HOST = 'sinemaarsivi.com'
const STALKER_TMDB_ID = 1398

const lock = lockFileSchema.parse(JSON.parse(readFileSync('data/lock.json', 'utf8')))
const stalkerEntry = lock.films.find((film) => film.tmdbId === STALKER_TMDB_ID)
if (!stalkerEntry) throw new Error(`data/lock.json has no film with tmdbId ${STALKER_TMDB_ID}`)
const stalker = stalkerEntry.slug
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[]
}
const expectedHeaders = vercel.headers.find(({ source }) => source === '/(.*)')!.headers
const host = SMOKE_URL ? new URL(SMOKE_URL).host : ''
const production = host === PRODUCTION_HOST

test.beforeEach(({}, testInfo) => {
  test.skip(!SMOKE_URL, 'Set SMOKE_URL to check a deployment')
  test.skip(testInfo.project.name !== 'desktop', 'The smoke check runs once, on desktop')
})

for (const path of ['/', `/film/${stalker}`, '/en']) {
  test(`${path} responds 200 with the security headers of vercel.json`, async ({ request }) => {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    const headers = response.headers()
    for (const { key, value } of expectedHeaders) {
      expect(headers[key.toLowerCase()], key).toBe(value)
    }
  })
}

test('a film page loads without Content Security Policy violations', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) problems.push(message.text())
  })
  await page.addInitScript(() => {
    const seen: string[] = []
    let evalProbes = 0
    Object.defineProperty(window, '__cspViolations', { value: seen })
    document.addEventListener('securitypolicyviolation', (event) => {
      // Zod 4 belge başına bir kez Function("") ile eval desteğini yoklar, hatayı yakalar ve
      // evalsiz çalışır; CSP bunu doğru engeller. Yalnızca bu ilk eval ihlali sayılmaz.
      if (event.violatedDirective === 'script-src' && event.blockedURI === 'eval') {
        evalProbes += 1
        if (evalProbes === 1) return
      }
      seen.push(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  await page.goto(`/film/${stalker}`, { waitUntil: 'networkidle' })
  const violations = await page.evaluate(
    () => (window as unknown as { __cspViolations: string[] }).__cspViolations,
  )
  expect([...violations, ...problems]).toEqual([])
})

test('www redirects to the bare domain', async ({ request }) => {
  test.skip(!production, 'Only the production host has the www domain')
  const response = await request.get(`https://www.${host}/`, { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers()['location']).toBe(`https://${host}/`)
})

// SDK betiği adresi Vercel'in projeye özel yoluna göre değişir; betik SDK işaretinden bulunur.
test('production loads Vercel Web Analytics', async ({ page, request }) => {
  test.skip(!production, 'Analytics loads only on the production deployment')
  await page.goto('/')
  const script = page.locator('script[data-sdkn^="@vercel/analytics"]')
  await expect(script).toHaveCount(1)
  const src = new URL((await script.getAttribute('src')) ?? '', page.url())
  expect(src.origin).toBe(new URL(page.url()).origin)
  expect((await request.get(src.href)).status()).toBe(200)
})

// vercel.json yönlendirmeleri: yalnızca dağıtımda çalışır, yerel sunucu onları okumaz.
test('old collection addresses redirect permanently', async ({ request }) => {
  const renamed = await request.get('/collection/1980s-action-classics', { maxRedirects: 0 })
  expect(renamed.status()).toBe(308)
  expect(renamed.headers()['location']).toMatch(/\/collection\/american-action-classics$/)
  const removed = await request.get('/en/collection/1980s-slasher', { maxRedirects: 0 })
  expect(removed.status()).toBe(308)
  expect(removed.headers()['location']).toMatch(/\/en\/collections$/)
})

// Arama motorları: robots.txt sitemap'i adlandırır, sitemap XML olarak sunulur.
test('robots.txt and the sitemap are served for search engines', async ({ request }) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toContain(`Sitemap: https://${PRODUCTION_HOST}/sitemap.xml`)
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  expect(sitemap.headers()['content-type']).toMatch(/xml/)
  expect(await sitemap.text()).toContain(`<loc>https://${PRODUCTION_HOST}/</loc>`)
})
