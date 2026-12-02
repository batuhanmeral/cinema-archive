import { describe, expect, it } from 'vitest'
import { makePerson } from '@/data/fixtures'
import { buildPersonMetadata } from './metadata'

const SITE_URL = 'https://sinemaarsivi.com'
const GODARD = makePerson({
  tmdbId: 3776,
  name: 'Jean-Luc Godard',
  slug: 'jean-luc-godard',
  profilePath: '/godard.jpg',
})
const META = 'Yönetmen · 1930–2022 · Fransa · Arşivde 2 film'

describe('buildPersonMetadata', () => {
  it('sets the title, description and language alternates', () => {
    const m = buildPersonMetadata(GODARD, META, 'tr', SITE_URL)
    expect(m.title).toBe('Jean-Luc Godard · Sinema Arşivi')
    expect(m.description).toBe(META)
    expect(m.alternates?.canonical).toBe('https://sinemaarsivi.com/person/jean-luc-godard')
    expect(m.alternates?.languages).toEqual({
      tr: 'https://sinemaarsivi.com/person/jean-luc-godard',
      en: 'https://sinemaarsivi.com/en/person/jean-luc-godard',
    })
  })

  it('points the canonical URL at the English page itself', () =>
    expect(buildPersonMetadata(GODARD, META, 'en', SITE_URL).alternates?.canonical).toBe(
      'https://sinemaarsivi.com/en/person/jean-luc-godard',
    ))

  it('shares the profile photo and nothing without one', () => {
    expect(buildPersonMetadata(GODARD, META, 'tr', SITE_URL).openGraph?.images).toEqual([
      'https://image.tmdb.org/t/p/w500/godard.jpg',
    ])
    const noPhoto = { ...GODARD, profilePath: null }
    expect(buildPersonMetadata(noPhoto, META, 'tr', SITE_URL)).not.toHaveProperty('openGraph')
  })
})
