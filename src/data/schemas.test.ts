import { describe, expect, it } from 'vitest'
import { makeFilm, makePersonPage } from './fixtures'
import { filmSchema, movementSchema, partialDateSchema, personPagesFileSchema } from './schemas'

describe('filmSchema', () => {
  it('accepts the fixture film', () => expect(filmSchema.parse(makeFilm())).toEqual(makeFilm()))
  it('rejects an uppercase slug', () =>
    expect(() => filmSchema.parse(makeFilm({ slug: 'Stalker-1979' }))).toThrow())
  it('rejects an empty Turkish title', () =>
    expect(() => filmSchema.parse(makeFilm({ title: { tr: '', en: 'Stalker' } }))).toThrow())
  it('accepts a missing Turkish overview as null', () =>
    expect(
      filmSchema.parse(makeFilm({ overview: { tr: null, en: 'A guide…' } })).overview.tr,
    ).toBeNull())
  it('rejects a trailer key that is not a plain YouTube id', () => {
    for (const trailerKey of ['abc"onload="x', '../../evil', 'a?b=1', '', 'x'.repeat(65)]) {
      expect(filmSchema.safeParse(makeFilm({ trailerKey })).success, trailerKey).toBe(false)
    }
  })
  it('accepts a plain YouTube id or no trailer', () => {
    expect(filmSchema.parse(makeFilm({ trailerKey: 'JCuwthn-R_g' })).trailerKey).toBe('JCuwthn-R_g')
    expect(filmSchema.parse(makeFilm({ trailerKey: null })).trailerKey).toBeNull()
  })
  it('accepts a film that left every source list', () =>
    expect(filmSchema.parse(makeFilm({ sources: [] })).sources).toEqual([]))
})

describe('movementSchema', () => {
  const movement = {
    slug: 'romanian-new-wave',
    name: { tr: 'Romanya Yeni Dalgası', en: 'Romanian New Wave' },
    years: { start: 2001, end: null },
    countries: ['RO'],
    pioneerIds: [1],
    filmIds: [1398],
  }
  const parse = (overrides: object) => movementSchema.safeParse({ ...movement, ...overrides })

  it('accepts an ongoing movement', () => expect(parse({}).success).toBe(true))
  it('rejects an end year before the start year', () =>
    expect(parse({ years: { start: 1966, end: 1958 } }).success).toBe(false))
  it('rejects empty countries', () => expect(parse({ countries: [] }).success).toBe(false))
  it('rejects empty filmIds', () => expect(parse({ filmIds: [] }).success).toBe(false))
})

describe('partialDateSchema', () => {
  it('accepts year, month and day precision', () => {
    for (const value of ['1930', '1930-12', '1930-12-03']) {
      expect(partialDateSchema.safeParse(value).success, value).toBe(true)
    }
  })
  it('rejects other shapes', () => {
    for (const value of ['', '30', '1930-1', '1930-12-3', '1930-12-03T00:00:00Z']) {
      expect(partialDateSchema.safeParse(value).success, value).toBe(false)
    }
  })
})

describe('personPagesFileSchema', () => {
  it('accepts pages sorted by id', () =>
    expect(
      personPagesFileSchema.safeParse([makePersonPage({ tmdbId: 1 }), makePersonPage({ tmdbId: 2 })])
        .success,
    ).toBe(true))
  it('rejects a duplicate id', () =>
    expect(personPagesFileSchema.safeParse([makePersonPage(), makePersonPage()]).success).toBe(
      false,
    ))
  it('rejects unsorted ids', () =>
    expect(
      personPagesFileSchema.safeParse([makePersonPage({ tmdbId: 2 }), makePersonPage({ tmdbId: 1 })])
        .success,
    ).toBe(false))
  it('rejects a lowercase country code', () =>
    expect(personPagesFileSchema.safeParse([makePersonPage({ countries: ['fr'] })]).success).toBe(
      false,
    ))
})
