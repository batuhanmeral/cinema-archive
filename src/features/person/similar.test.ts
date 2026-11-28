import { describe, expect, it } from 'vitest'
import { makeFilm, makeMovement, makePerson } from '@/data/fixtures'
import type { CrewJob, Film, Movement, Person } from '@/data/schemas'
import { similarPeople } from './similar'
import type { PersonViewContext } from './view-model'

const person = (tmdbId: number, name: string, slug: string | null = name.toLowerCase()) =>
  makePerson({ tmdbId, name, slug, profilePath: `/${tmdbId}.jpg` })

let nextFilmId = 1000
function film(
  directors: number[],
  actors: number[] = [],
  extra: { crew?: [number, CrewJob][]; title?: string } = {},
): Film {
  const id = nextFilmId++
  return makeFilm({
    tmdbId: id,
    slug: `film-${id}`,
    title: { tr: `${extra.title ?? 'Film'} TR`, en: extra.title ?? `Film ${id}` },
    crew: [
      ...directors.map((personId) => ({ personId, job: 'director' as const })),
      ...(extra.crew ?? []).map(([personId, job]) => ({ personId, job })),
    ],
    cast: actors.map((personId, order) => ({ personId, character: 'X', order })),
  })
}

function context(films: Film[], people: Person[], movements: Movement[] = []): PersonViewContext {
  return {
    films,
    people: new Map(people.map((p) => [p.tmdbId, p])),
    pages: new Map(),
    genres: new Map(),
    themes: new Map(),
    movements,
    countriesInArchive: new Set(),
    bio: null,
  }
}

const GODARD = person(1, 'Godard')
const TRUFFAUT = person(2, 'Truffaut')
const RESNAIS = person(3, 'Resnais')
const KARINA = person(10, 'Karina')
const LEAUD = person(11, 'Leaud')
const RAKSAN = person(20, 'Raksan', null)

describe('similarPeople: directors', () => {
  it('ranks same movement (3) above a single shared actor (2)', () => {
    const a = film([1], [])
    const b = film([2], [])
    const c = film([3], [10])
    const d = film([1], [10])
    const movement = makeMovement({
      slug: 'wave',
      name: { tr: 'Dalga', en: 'Wave' },
      filmIds: [a.tmdbId, b.tmdbId],
    })
    const result = similarPeople(
      GODARD,
      context([a, b, c, d], [GODARD, TRUFFAUT, RESNAIS, KARINA], [movement]),
      'tr',
    )
    expect(result.map((p) => p.name)).toEqual(['Truffaut', 'Resnais'])
    expect(result[0]?.reason).toBe('Aynı akım')
    expect(result[1]?.reason).toBe('Ortak oyuncu: Karina')
  })

  it('ranks two shared actors (4) above the same movement (3)', () => {
    const a = film([1], [10, 11])
    const b = film([2], [10, 11])
    const c = film([3], [])
    const e = film([1], [])
    const movement = makeMovement({ slug: 'wave', filmIds: [e.tmdbId, c.tmdbId] })
    const result = similarPeople(
      GODARD,
      context([a, b, c, e], [GODARD, TRUFFAUT, RESNAIS, KARINA, LEAUD], [movement]),
      'en',
    )
    expect(result.map((p) => p.name)).toEqual(['Truffaut', 'Resnais'])
    expect(result[0]?.reason).toBe('Shared actor: Karina')
    expect(result[1]?.reason).toBe('Same movement')
  })

  it('uses the strongest single signal as the reason', () => {
    const a = film([1], [10])
    const b = film([2], [10])
    const result = similarPeople(GODARD, context([a, b], [GODARD, TRUFFAUT, KARINA]), 'tr')
    expect(result).toHaveLength(1)
    expect(result[0]?.reason).toBe('Ortak oyuncu: Karina')
  })

  it('names shared composers and cinematographers', () => {
    const a = film([1], [], {
      crew: [
        [30, 'composer'],
        [31, 'cinematographer'],
      ],
    })
    const b = film([2], [], { crew: [[30, 'composer']] })
    const c = film([3], [], { crew: [[31, 'cinematographer']] })
    const composer = person(30, 'Delerue')
    const cine = person(31, 'Coutard')
    const result = similarPeople(
      GODARD,
      context([a, b, c], [GODARD, TRUFFAUT, RESNAIS, composer, cine]),
      'en',
    )
    expect(result.map((p) => [p.name, p.reason])).toEqual([
      ['Truffaut', 'Shared composer: Delerue'],
      ['Resnais', 'Shared cinematographer: Coutard'],
    ])
  })

  it('breaks ties by film count, then TMDB id', () => {
    const a = film([1], [10])
    const b = film([2], [10])
    const c = film([3], [10])
    const d = film([3], [])
    const result = similarPeople(
      GODARD,
      context([a, b, c, d], [GODARD, TRUFFAUT, RESNAIS, KARINA]),
      'tr',
    )
    expect(result.map((p) => p.name)).toEqual(['Resnais', 'Truffaut'])
    const e = film([4], [10])
    const FOUR = person(4, 'Four')
    const tied = similarPeople(GODARD, context([a, b, e], [GODARD, TRUFFAUT, FOUR, KARINA]), 'tr')
    expect(tied.map((p) => p.name)).toEqual(['Truffaut', 'Four'])
  })

  it('excludes the person and people without a page, and counts only top-8 billing', () => {
    const a = film([1], [10])
    const b = film([2], [10])
    const ghost = film([5], [10])
    const ninth = film([3], [101, 102, 103, 104, 105, 106, 107, 108, 10])
    const result = similarPeople(
      GODARD,
      context([a, b, ghost, ninth], [GODARD, TRUFFAUT, RESNAIS, KARINA, person(5, 'Ghost', null)]),
      'tr',
    )
    expect(result.map((p) => p.name)).toEqual(['Truffaut'])
  })

  it('returns person fields and the film count note', () => {
    const a = film([1], [10])
    const b = film([2], [10])
    const b2 = film([2], [])
    const [first] = similarPeople(GODARD, context([a, b, b2], [GODARD, TRUFFAUT, KARINA]), 'tr')
    expect(first).toMatchObject({
      name: 'Truffaut',
      href: '/person/truffaut',
      profilePath: '/2.jpg',
      note: '2 film',
    })
    const [en] = similarPeople(GODARD, context([a, b, b2], [GODARD, TRUFFAUT, KARINA]), 'en')
    expect(en?.note).toBe('2 films')
    expect(en?.href).toBe('/en/person/truffaut')
  })

  it('caps the list at 12', () => {
    const others = Array.from({ length: 15 }, (_, i) => person(200 + i, `D${i}`))
    const films = [film([1], [10]), ...others.map((o) => film([o.tmdbId], [10]))]
    const result = similarPeople(GODARD, context(films, [GODARD, KARINA, ...others]), 'tr')
    expect(result).toHaveLength(12)
  })

  it('returns nothing without any shared signal', () => {
    const films = [film([1], [10]), film([2], [11])]
    expect(similarPeople(GODARD, context(films, [GODARD, TRUFFAUT, KARINA, LEAUD]), 'tr')).toEqual(
      [],
    )
    expect(RAKSAN.slug).toBeNull()
  })
})

describe('similarPeople: actors', () => {
  it('uses a shared film as the reason, in the locale title', () => {
    const f = film([1], [10, 11], { title: 'Pierrot' })
    const result = similarPeople(KARINA, context([f], [GODARD, KARINA, LEAUD]), 'en')
    expect(result.map((p) => [p.name, p.reason])).toEqual([['Leaud', 'Same film: Pierrot']])
    expect(similarPeople(KARINA, context([f], [GODARD, KARINA, LEAUD]), 'tr')[0]?.reason).toBe(
      'Aynı film: Pierrot TR',
    )
  })

  it('adds a shared director and the same movement', () => {
    const a = film([1], [10])
    const b = film([1], [11])
    const movement = makeMovement({ slug: 'm', filmIds: [a.tmdbId, b.tmdbId] })
    const [first] = similarPeople(
      KARINA,
      context([a, b], [GODARD, KARINA, LEAUD], [movement]),
      'tr',
    )
    // Ortak yönetmen 2 + aynı akım 1; en güçlü tek sinyal yönetmen.
    expect(first?.reason).toBe('Ortak yönetmen: Godard')
    expect(first?.note).toBe('1 film')
  })

  it('uses the same movement alone as a weak signal', () => {
    const a = film([1], [10])
    const b = film([2], [11])
    const movement = makeMovement({ slug: 'm', filmIds: [a.tmdbId, b.tmdbId] })
    const result = similarPeople(
      KARINA,
      context([a, b], [GODARD, TRUFFAUT, KARINA, LEAUD], [movement]),
      'tr',
    )
    expect(result.map((p) => [p.name, p.reason])).toEqual([['Leaud', 'Aynı akım']])
  })

  it('ignores credits beyond the top 8 billed', () => {
    const f = film([1], [10, 21, 22, 23, 24, 25, 26, 27, 11])
    expect(similarPeople(KARINA, context([f], [GODARD, KARINA, LEAUD]), 'tr')).toEqual([])
  })
})
