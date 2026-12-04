import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { store } from '@/lib/data'

type Redirect = { source: string; destination: string; permanent: boolean }

const { redirects = [] } = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  redirects?: Redirect[]
}
const live = new Set(store.collections().map((collection) => collection.slug))
const COLLECTION_PATH = /^(\/en)?\/collection\/([a-z0-9-]+)$/
const LIST_PATH = /^(\/en)?\/collections$/
const language = (path: string) => (path.startsWith('/en/') ? 'en' : 'tr')

// Yayına girdikten sonra adı değişen ya da kaldırılan koleksiyonların eski adresleri (2026-12-04).
const MOVED: Record<string, string | null> = {
  '1980s-action-classics': 'american-action-classics',
  '1980s-coming-of-age': 'coming-of-age',
  '1990s-independent-crime': null,
  '1980s-slasher': null,
}

describe('collection redirects in vercel.json', () => {
  it.each(Object.entries(MOVED))('sends %s to its new place in both languages', (old, next) => {
    for (const prefix of ['', '/en']) {
      const found = redirects.find(({ source }) => source === `${prefix}/collection/${old}`)
      expect(found, `${prefix}/collection/${old}`).toEqual({
        source: `${prefix}/collection/${old}`,
        destination: next ? `${prefix}/collection/${next}` : `${prefix}/collections`,
        permanent: true,
      })
    }
  })

  it('never redirects a live collection and always lands on a page that exists', () => {
    for (const { source, destination } of redirects) {
      const from = COLLECTION_PATH.exec(source)
      if (!from) continue
      expect(live.has(from[2]!), source).toBe(false)
      const to = COLLECTION_PATH.exec(destination)
      expect(Boolean(to ? live.has(to[2]!) : LIST_PATH.test(destination)), destination).toBe(true)
      expect(language(destination), source).toBe(language(source))
    }
  })
})
