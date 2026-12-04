import { expect, test } from '@playwright/test'
import { readdirSync } from 'node:fs'
import path from 'node:path'

const SITE_URL = 'https://sinemaarsivi.com'
const NOT_PAGES = new Set(['/404', '/_not-found'])

// out/ içindeki her HTML dosyası bir sayfadır: out/film/x.html, /film/x; out/index.html, /.
function exportedPages(dir = 'out', prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return exportedPages(path.join(dir, entry.name), `${prefix}/${entry.name}`)
    }
    if (!entry.name.endsWith('.html')) return []
    const page = `${prefix}/${entry.name.slice(0, -'.html'.length)}`
    return NOT_PAGES.has(page) ? [] : [page === '/index' ? '/' : page]
  })
}

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The files are the same on every viewport')
})

test('the sitemap lists exactly the exported pages', async ({ request }) => {
  const response = await request.get('/sitemap.xml')
  expect(response.status()).toBe(200)
  const xml = await response.text()
  const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url!)
  expect(listed.every((url) => url.startsWith(`${SITE_URL}/`))).toBe(true)
  const paths = listed.map((url) => url.slice(SITE_URL.length))
  expect(new Set(paths).size).toBe(paths.length)
  expect(paths.sort()).toEqual(exportedPages().sort())
})

test('robots.txt lets crawlers in and names the sitemap', async ({ request }) => {
  const response = await request.get('/robots.txt')
  expect(response.status()).toBe(200)
  const body = await response.text()
  expect(body).toMatch(/^User-Agent: \*$/m)
  expect(body).toMatch(/^Allow: \/$/m)
  expect(body).not.toMatch(/^Disallow:/m)
  expect(body).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`)
})
