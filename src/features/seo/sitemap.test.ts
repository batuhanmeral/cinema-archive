import { describe, expect, it } from 'vitest'
import { pagePeople } from '@/features/person/queries'
import { store } from '@/lib/data'
import { buildRobots, buildSitemap } from './sitemap'

const SITE = 'https://example.org'
const entries = buildSitemap(SITE)
const urls = entries.map(({ url }) => url)

describe('buildSitemap', () => {
  it('lists every page once in each language', () => {
    const perLocale =
      5 +
      store.movements().length +
      store.collections().length +
      store.films().length +
      pagePeople().length
    expect(urls).toHaveLength(perLocale * 2)
    expect(new Set(urls).size).toBe(urls.length)
    // Google bir sitemap dosyasında en fazla 50.000 adres okur.
    expect(urls.length).toBeLessThanOrEqual(50_000)
  })

  it('uses absolute addresses on the site for the home, list and detail pages', () => {
    const film = store.films()[0]!
    for (const path of [
      '/',
      '/en',
      '/movements',
      '/en/collections',
      '/directors',
      '/en/archive',
      `/film/${film.slug}`,
      `/en/film/${film.slug}`,
    ]) {
      expect(urls, path).toContain(`${SITE}${path}`)
    }
    expect(urls.every((url) => url.startsWith(`${SITE}/`))).toBe(true)
  })

  it('links each page to its counterpart in the other language', () => {
    for (const { url, alternates } of entries) {
      const path = url.slice(SITE.length)
      const tr = path === '/en' ? '/' : path.replace(/^\/en\//, '/')
      const en = tr === '/' ? '/en' : `/en${tr}`
      expect(alternates?.languages, url).toEqual({ tr: `${SITE}${tr}`, en: `${SITE}${en}` })
    }
  })
})

describe('buildRobots', () => {
  it('lets every crawler in and points to the sitemap', () => {
    expect(buildRobots(SITE)).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${SITE}/sitemap.xml`,
    })
  })
})
