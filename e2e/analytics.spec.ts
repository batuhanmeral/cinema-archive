import { expect, test } from '@playwright/test'

// Analitik yalnızca Vercel üretim derlemesinde çizilir; yerel derleme hiçbir istek yapmaz.
test('a local build sends nothing to Vercel Web Analytics', async ({ page }) => {
  test.skip(!!process.env.SMOKE_URL, 'A deployment under SMOKE_URL may be the production one')
  const requests: string[] = []
  page.on('request', (request) => {
    if (/_vercel\/insights|va\.vercel-scripts\.com/.test(request.url())) {
      requests.push(request.url())
    }
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.goto('/en', { waitUntil: 'networkidle' })
  expect(requests).toEqual([])
})
