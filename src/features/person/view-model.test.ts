import { describe, expect, it } from 'vitest'
import { makeFilm, makeMovement, makePerson, makePersonPage } from '@/data/fixtures'
import type { Genre, Person, PersonPage, Theme } from '@/data/schemas'
import type { Block } from '@/lib/texts/parse'
import { buildPersonView, type PersonViewContext } from './view-model'

const GODARD = makePerson({
  tmdbId: 3776,
  name: 'Jean-Luc Godard',
  slug: 'jean-luc-godard',
  profilePath: '/godard.jpg',
})
const KARINA = makePerson({
  tmdbId: 10,
  name: 'Anna Karina',
  slug: 'anna-karina',
  profilePath: null,
})
const OTHER = makePerson({ tmdbId: 99, name: 'Someone Else', slug: null })

const GODARD_PAGE = makePersonPage({
  tmdbId: 3776,
  born: '1930-12-03',
  died: '2022-09-13',
  birthPlace: { tr: 'Paris', en: 'Paris' },
  deathPlace: { tr: 'Rolle', en: 'Rolle' },
  countries: ['FR', 'CH'],
})
const KARINA_PAGE = makePersonPage({
  tmdbId: 10,
  born: '1946',
  died: null,
  birthPlace: null,
  deathPlace: null,
  countries: [],
})

const GENRES = new Map<number, Genre>([[80, { id: 80, tr: 'Suç', en: 'Crime' }]])
const THEMES = new Map<number, Theme>([
  [5, { keywordId: 5, name: 'paris', tr: 'Paris', en: 'Paris' }],
])

const PIERROT = makeFilm({
  tmdbId: 2,
  slug: 'pierrot-le-fou-1965',
  year: 1965,
  title: { tr: 'Çılgın Pierrot', en: 'Pierrot le Fou' },
  originalTitle: 'Pierrot le fou',
  poster: { tr: '/pierrot-tr.jpg', en: '/pierrot-en.jpg' },
  backdrops: ['/pierrot-bd.jpg'],
  countries: ['FR', 'IT'],
  voteCount: 900,
  crew: [{ personId: 3776, job: 'director' }],
  cast: [{ personId: 10, character: 'Marianne', order: 1 }],
  genreIds: [80],
  keywordIds: [5],
})
// Godard bu filmde hem yönetmen hem senarist, iki rolde de oynuyor.
const BREATHLESS = makeFilm({
  tmdbId: 1,
  slug: 'breathless-1960',
  year: 1960,
  title: { tr: 'Serseri Aşıklar', en: 'Breathless' },
  originalTitle: 'À bout de souffle',
  poster: { tr: '/breathless-tr.jpg', en: '/breathless-en.jpg' },
  backdrops: [],
  countries: ['FR'],
  voteCount: 500,
  crew: [
    { personId: 3776, job: 'writer' },
    { personId: 3776, job: 'director' },
  ],
  cast: [
    { personId: 3776, character: 'B', order: 9 },
    { personId: 3776, character: 'A', order: 10 },
  ],
})
const UNRELATED = makeFilm({
  tmdbId: 3,
  slug: 'unrelated-1970',
  year: 1970,
  countries: ['US'],
  voteCount: 99999,
  crew: [{ personId: 99, job: 'director' }],
  cast: [],
})

const NEW_WAVE = makeMovement({
  slug: 'french-new-wave',
  name: { tr: 'Fransız Yeni Dalgası', en: 'French New Wave' },
  filmIds: [1],
})
const OTHER_MOVEMENT = makeMovement({
  slug: 'other',
  name: { tr: 'Başka', en: 'Other' },
  filmIds: [3],
})

const BIO: Block[] = [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Bio.' }] }]

function context(overrides: Partial<PersonViewContext> = {}): PersonViewContext {
  return {
    films: [PIERROT, BREATHLESS, UNRELATED],
    people: new Map<number, Person>([GODARD, KARINA, OTHER].map((p) => [p.tmdbId, p])),
    pages: new Map<number, PersonPage>([GODARD_PAGE, KARINA_PAGE].map((p) => [p.tmdbId, p])),
    genres: GENRES,
    themes: THEMES,
    movements: [NEW_WAVE, OTHER_MOVEMENT],
    countriesInArchive: new Set(['FR', 'IT', 'US']),
    bio: null,
    ...overrides,
  }
}

const rowOf = (view: ReturnType<typeof buildPersonView>, key: string) =>
  view.index.find((row) => row.key === key)

describe('buildPersonView: hero', () => {
  it('writes the director meta line', () => {
    const view = buildPersonView(GODARD, 'tr', context())
    expect(view.name).toBe('Jean-Luc Godard')
    expect(view.meta).toBe('Yönetmen · 1930–2022 · Fransa · Arşivde 2 film')
    expect(buildPersonView(GODARD, 'en', context()).meta).toBe(
      'Director · 1930–2022 · France · 2 films in the archive',
    )
  })

  it('writes the birth year for a living actor', () => {
    expect(buildPersonView(KARINA, 'tr', context()).meta).toBe(
      'Oyuncu · 1946 doğumlu · Arşivde 1 film',
    )
    expect(buildPersonView(KARINA, 'en', context()).meta).toBe(
      'Actor · born 1946 · 1 film in the archive',
    )
  })

  it('leaves the years out when the birth is unknown', () => {
    const pages = new Map([[3776, { ...GODARD_PAGE, born: null }]])
    expect(buildPersonView(GODARD, 'tr', context({ pages })).meta).toBe(
      'Yönetmen · Fransa · Arşivde 2 film',
    )
  })

  it('leaves the years and the country out without a fact page entry', () => {
    expect(buildPersonView(GODARD, 'tr', context({ pages: new Map() })).meta).toBe(
      'Yönetmen · Arşivde 2 film',
    )
  })

  it('puts the country most of the credited films list first', () => {
    const tarkovsky = makePerson()
    const page = makePersonPage({ countries: ['FR', 'IT', 'SU'] })
    const soviet = (tmdbId: number, countries: string[]) =>
      makeFilm({ tmdbId, slug: `s-${tmdbId}`, countries })
    const ctx = context({
      films: [soviet(11, ['SU']), soviet(12, ['SU', 'IT']), soviet(13, ['SU'])],
      pages: new Map([[8452, page]]),
      countriesInArchive: new Set(['SU', 'IT', 'FR']),
    })
    const view = buildPersonView(tarkovsky, 'tr', ctx)
    expect(view.meta).toBe('Yönetmen · 1932–1986 · Sovyetler Birliği · Arşivde 3 film')
    expect(rowOf(view, 'country')?.items.map((item) => item.text)).toEqual([
      'Sovyetler Birliği',
      'İtalya',
      'Fransa',
    ])
  })

  it('keeps the stored order for countries with the same film count', () => {
    const view = buildPersonView(GODARD, 'tr', context())
    expect(rowOf(view, 'country')?.items.map((item) => item.text)).toEqual(['Fransa', 'İsviçre'])
  })

  it('uses the most-voted credited film poster in the current locale', () => {
    expect(buildPersonView(GODARD, 'tr', context()).heroImage).toBe('/pierrot-tr.jpg')
    expect(buildPersonView(GODARD, 'en', context()).heroImage).toBe('/pierrot-en.jpg')
  })

  it('falls back to the other locale poster, then the first backdrop', () => {
    const otherLocale = { ...PIERROT, poster: { tr: null, en: '/pierrot-en.jpg' } }
    expect(
      buildPersonView(GODARD, 'tr', context({ films: [otherLocale, BREATHLESS] })).heroImage,
    ).toBe('/pierrot-en.jpg')
    const backdropOnly = { ...PIERROT, poster: { tr: null, en: null } }
    expect(
      buildPersonView(GODARD, 'tr', context({ films: [backdropOnly, BREATHLESS] })).heroImage,
    ).toBe('/pierrot-bd.jpg')
  })

  it('tries the next most-voted film when the first has no image', () => {
    const bare = { ...PIERROT, poster: { tr: null, en: null }, backdrops: [] }
    expect(buildPersonView(GODARD, 'tr', context({ films: [bare, BREATHLESS] })).heroImage).toBe(
      '/breathless-tr.jpg',
    )
    const bareToo = { ...BREATHLESS, poster: { tr: null, en: null } }
    expect(buildPersonView(GODARD, 'tr', context({ films: [bare, bareToo] })).heroImage).toBeNull()
  })

  it('keeps the profile photo as the portrait', () => {
    expect(buildPersonView(GODARD, 'tr', context()).portrait).toBe('/godard.jpg')
    expect(buildPersonView(KARINA, 'tr', context()).portrait).toBeNull()
  })
})

describe('buildPersonView: index', () => {
  it('writes birth and death with places', () => {
    const view = buildPersonView(GODARD, 'tr', context())
    expect(rowOf(view, 'born')).toEqual({
      key: 'born',
      label: 'Doğum',
      items: [{ text: '3 Aralık 1930, Paris' }],
    })
    expect(rowOf(view, 'died')?.items).toEqual([{ text: '13 Eylül 2022, Rolle' }])
    expect(rowOf(buildPersonView(GODARD, 'en', context()), 'born')?.items).toEqual([
      { text: '3 December 1930, Paris' },
    ])
  })

  it('links a country only when an archive film has it', () => {
    expect(rowOf(buildPersonView(GODARD, 'tr', context()), 'country')?.items).toEqual([
      { text: 'Fransa', href: '/archive?country=FR' },
      { text: 'İsviçre' },
    ])
  })

  it('lists the roles in the fixed order', () => {
    const view = buildPersonView(GODARD, 'tr', context())
    expect(rowOf(view, 'roles')?.items).toEqual([
      { text: 'Yönetmen' },
      { text: 'Senaryo' },
      { text: 'Oyuncu' },
    ])
    expect(rowOf(buildPersonView(GODARD, 'en', context()), 'roles')?.label).toBe('Roles')
  })

  it('links the movements of the directed films', () => {
    expect(rowOf(buildPersonView(GODARD, 'tr', context()), 'movements')?.items).toEqual([
      { text: 'Fransız Yeni Dalgası', href: '/movement/french-new-wave' },
    ])
  })

  it('takes an actor movements from top-8 billed films', () => {
    const movement = makeMovement({ slug: 'pierrot-wave', filmIds: [2] })
    const view = buildPersonView(KARINA, 'en', context({ movements: [NEW_WAVE, movement] }))
    expect(rowOf(view, 'movements')?.items).toEqual([
      { text: 'French New Wave', href: '/en/movement/pierrot-wave' },
    ])
  })

  it('leaves out rows without facts', () => {
    const view = buildPersonView(KARINA, 'tr', context())
    expect(view.index.map((row) => row.key)).toEqual(['born', 'roles'])
    expect(rowOf(view, 'born')?.items).toEqual([{ text: '1946' }])
  })

  it('keeps the labels in the fixed order', () => {
    expect(buildPersonView(GODARD, 'tr', context()).index.map((row) => row.label)).toEqual([
      'Doğum',
      'Ölüm',
      'Ülke',
      'Görevleri',
      'Akımlar',
    ])
  })
})

describe('buildPersonView: films', () => {
  it('lists credited films once each, by year', () => {
    const view = buildPersonView(GODARD, 'tr', context())
    expect(view.films.map((row) => [row.number, row.title, row.year])).toEqual([
      [1, 'Serseri Aşıklar', 1960],
      [2, 'Çılgın Pierrot', 1965],
    ])
  })

  it('writes the crew roles, then the characters', () => {
    const [breathless, pierrot] = buildPersonView(GODARD, 'tr', context()).films
    expect(breathless?.credit).toEqual([{ text: 'Yönetmen, Senaryo · B / A' }])
    expect(pierrot?.credit).toEqual([{ text: 'Yönetmen' }])
    expect(buildPersonView(KARINA, 'tr', context()).films[0]?.credit).toEqual([
      { text: 'Marianne' },
    ])
  })

  it('names the role when a cast credit has no character', () => {
    const film = { ...PIERROT, cast: [{ personId: 10, character: '', order: 0 }] }
    expect(buildPersonView(KARINA, 'en', context({ films: [film] })).films[0]?.credit).toEqual([
      { text: 'Actor' },
    ])
  })

  it('fills the row like a collection row', () => {
    const row = buildPersonView(GODARD, 'en', context()).films[1]
    expect(row).toMatchObject({
      href: '/en/film/pierrot-le-fou-1965',
      posterPath: '/pierrot-en.jpg',
      title: 'Pierrot le Fou',
      originalTitle: 'Pierrot le fou',
      genres: [{ text: 'Crime', href: '/en/archive?genre=80' }],
      themes: [{ text: 'Paris', href: '/en/archive?theme=5' }],
    })
  })
})

describe('buildPersonView: flags', () => {
  it('marks a person who directed an archive film', () => {
    expect(buildPersonView(GODARD, 'tr', context()).isDirector).toBe(true)
    expect(buildPersonView(KARINA, 'tr', context()).isDirector).toBe(false)
  })

  it('passes the biography through', () => {
    expect(buildPersonView(GODARD, 'tr', context()).bio).toBeNull()
    expect(buildPersonView(GODARD, 'tr', context({ bio: BIO })).bio).toBe(BIO)
  })
})
