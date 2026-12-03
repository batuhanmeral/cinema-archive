import { describe, expect, it } from 'vitest'
import { makeCollection, makeMovement, makePerson, makePersonPage } from '../src/data/fixtures'
import { HttpError } from './lib/http'
import { type RefreshDeps, runRefresh } from './run-refresh'
import { type LockFile, type MovementContent, refreshReportSchema } from './schemas'
import type { TmdbMovie } from './sources/tmdb'

const actor = (id: number, order = 1) => ({
  id,
  name: `Actor ${id}`,
  character: 'X',
  order,
  profile_path: null,
})

function movie(id: number, overrides: Partial<TmdbMovie> = {}): TmdbMovie {
  return {
    id,
    title: `Film ${id}`,
    original_title: `Film ${id}`,
    overview: `Fresh overview ${id}.`,
    release_date: '1960-01-01',
    runtime: 90,
    adult: false,
    vote_count: 1000 + id,
    poster_path: null,
    genres: [],
    production_countries: [{ iso_3166_1: 'FR' }],
    spoken_languages: [{ iso_639_1: 'fr' }],
    production_companies: [],
    credits: {
      cast: [actor(900, 0), actor(901)],
      crew: [director(800 + id)],
    },
    images: { posters: [], backdrops: [] },
    videos: { results: [] },
    keywords: { keywords: [] },
    translations: { translations: [] },
    ...overrides,
  } as TmdbMovie
}

const lock: LockFile = {
  version: 1,
  films: [
    { tmdbId: 1, slug: 'film-1-1960', sources: ['cult-list'], addedAt: '2026-10-30' },
    { tmdbId: 2, slug: 'film-2-1960', sources: ['movement:new-wave'], addedAt: '2026-10-30' },
    { tmdbId: 3, slug: 'film-3-1961', sources: ['cult-list'], addedAt: '2026-10-30' },
    { tmdbId: 4, slug: 'film-4-1970', sources: ['cult-list'], addedAt: '2026-10-30' },
  ],
}

const content: MovementContent = {
  slug: 'new-wave',
  name: { tr: 'Yeni Dalga', en: 'New Wave' },
  years: { start: 1958, end: 1969 },
  countries: ['FR'],
  wikipedia: { article: 'New Wave', categories: [] },
  pioneerIds: [801],
}

const director = (id: number) => ({
  id,
  name: `Director ${id - 800}`,
  job: 'Director',
  profile_path: null,
})

const baseMovies = () =>
  new Map<number, TmdbMovie>([
    [1, movie(1)],
    [2, movie(2, { credits: { cast: [actor(900, 0)], crew: [director(802)] } })],
    [3, movie(3, { release_date: '1961-05-01' })],
    [4, movie(4, { adult: true, release_date: '1970-01-01' })],
  ])

function fakeDeps(movies = baseMovies(), overrides: Partial<RefreshDeps> = {}): RefreshDeps {
  return {
    fetchMovie: async (id) => {
      const found = movies.get(id)
      if (!found) throw new HttpError(404, `https://api.test/movie/${id}`)
      return found
    },
    awardCounts: async () => new Map([[1, { cannes: 1 }]]),
    fetchGenres: async () => [{ id: 18, tr: 'Dram', en: 'Drama' }],
    personFacts: async () => new Map(),
    movementContents: [content],
    lock: structuredClone(lock),
    publishedSlugs: new Set(['film-1-1960', 'film-2-1960', 'film-3-1961']),
    people: [
      makePerson({ tmdbId: 801, name: 'Director 1', slug: 'director-1' }),
      makePerson({ tmdbId: 803, name: 'Director 3', slug: 'director-3' }),
      makePerson({ tmdbId: 900, name: 'Actor 900', slug: 'actor-900' }),
      makePerson({ tmdbId: 901, name: 'Actor 901', slug: null }),
      makePerson({ tmdbId: 999, name: 'Former Person', slug: 'former-person' }),
    ],
    personPages: [801, 803, 900].map((tmdbId) => makePersonPage({ tmdbId })),
    movements: [makeMovement({ slug: 'new-wave', pioneerIds: [801], filmIds: [1, 2, 3] })],
    collections: [makeCollection({ slug: 'early', filmIds: [2, 3] })],
    now: '2026-12-01T03:00:00.000Z',
    ...overrides,
  }
}

const withMovie = (id: number, overrides: Partial<TmdbMovie>) => {
  const movies = baseMovies()
  movies.set(id, { ...movies.get(id)!, ...overrides })
  return movies
}

describe('runRefresh', () => {
  it('refreshes film values but keeps slugs, sources and group membership', async () => {
    const out = await runRefresh(fakeDeps())
    expect(out.films.map((film) => [film.tmdbId, film.slug, film.sources])).toEqual([
      [1, 'film-1-1960', ['cult-list']],
      [2, 'film-2-1960', ['movement:new-wave']],
      [3, 'film-3-1961', ['cult-list']],
    ])
    expect(out.films.find((film) => film.tmdbId === 1)).toMatchObject({
      voteCount: 1001,
      overview: { en: 'Fresh overview 1.' },
      awards: { cannes: 1 },
    })
    expect(out.movements).toEqual([
      makeMovement({ slug: 'new-wave', pioneerIds: [801], filmIds: [1, 2, 3] }),
    ])
    expect(out.collections).toEqual([makeCollection({ slug: 'early', filmIds: [2, 3] })])
    expect(out.genres).toEqual([{ id: 18, tr: 'Dram', en: 'Drama' }])
    expect(out.report).toEqual({
      generatedAt: '2026-12-01T03:00:00.000Z',
      counts: { films: 3, personPages: 4 },
      personPagesAdded: [{ tmdbId: 802, name: 'Director 2' }],
      personPagesRemoved: [],
      groupOrderChanged: [],
    })
  })

  it('moves a film whose year changed but keeps its slug, the lock and the group id set', async () => {
    const deps = fakeDeps(withMovie(2, { release_date: '1958-03-01' }))
    const out = await runRefresh(deps)
    expect(out.films.find((film) => film.tmdbId === 2)).toMatchObject({
      slug: 'film-2-1960',
      year: 1958,
    })
    expect(out.movements[0]!.filmIds).toEqual([2, 1, 3])
    expect(out.collections[0]!.filmIds).toEqual([2, 3])
    expect(out.report.groupOrderChanged).toEqual(['new-wave'])
    expect(deps.lock).toEqual(lock)
    expect(out).not.toHaveProperty('lock')
  })

  it('fails when a published film is now flagged adult', async () => {
    await expect(runRefresh(fakeDeps(withMovie(3, { adult: true })))).rejects.toThrow(
      'Film film-3-1961 is now flagged adult; run the list update',
    )
  })

  it('fails when an adult-excluded locked film is no longer flagged adult', async () => {
    await expect(runRefresh(fakeDeps(withMovie(4, { adult: false })))).rejects.toThrow(
      'Film film-4-1970 is no longer flagged adult; run the list update',
    )
  })

  it('fails when a locked film is gone from TMDB', async () => {
    const movies = baseMovies()
    movies.delete(3)
    await expect(runRefresh(fakeDeps(movies))).rejects.toThrow(
      'TMDB movie 3 no longer exists but is in the lock',
    )
  })

  it('fails when a movement pioneer no longer directs any member film', async () => {
    const movies = withMovie(1, { credits: { cast: [], crew: [director(805)] } })
    await expect(runRefresh(fakeDeps(movies))).rejects.toThrow(
      'Movement "new-wave" pioneer 801 directs none of its films',
    )
  })

  it('fails when a group film has no film file', async () => {
    const deps = fakeDeps(undefined, {
      collections: [makeCollection({ slug: 'early', filmIds: [2, 4] })],
    })
    await expect(runRefresh(deps)).rejects.toThrow('Group film 4 has no film file')
  })

  it('reports person pages that appear and disappear and keeps reserved slugs', async () => {
    const movies = baseMovies()
    // 900 drops to two top-billed films; 901 reaches three.
    movies.set(
      3,
      movie(3, {
        release_date: '1961-05-01',
        credits: { cast: [actor(901)], crew: [director(803)] },
      }),
    )
    movies.set(
      2,
      movie(2, { credits: { cast: [actor(900, 0), actor(901)], crew: [director(802)] } }),
    )
    const out = await runRefresh(fakeDeps(movies))
    expect(out.report.personPagesAdded).toEqual([
      { tmdbId: 802, name: 'Director 2' },
      { tmdbId: 901, name: 'Actor 901' },
    ])
    expect(out.report.personPagesRemoved).toEqual([{ tmdbId: 900, name: 'Actor 900' }])
    expect(out.people.find((person) => person.tmdbId === 999)).toMatchObject({
      slug: 'former-person',
    })
    expect(out.people.find((person) => person.tmdbId === 900)).toMatchObject({ slug: 'actor-900' })
  })

  it('writes a report that passes its schema and sends only published films to the award query', async () => {
    const asked: number[][] = []
    const out = await runRefresh(
      fakeDeps(undefined, {
        awardCounts: async (ids) => {
          asked.push(ids)
          return new Map()
        },
      }),
    )
    expect(refreshReportSchema.parse(out.report)).toEqual(out.report)
    expect(asked).toEqual([[1, 2, 3]])
  })

  it('lists a collection whose order changed', async () => {
    const deps = fakeDeps(withMovie(3, { release_date: '1959-01-01' }), {
      collections: [makeCollection({ slug: 'early', filmIds: [2, 3] })],
    })
    const out = await runRefresh(deps)
    expect(out.collections[0]!.filmIds).toEqual([3, 2])
    expect(out.report.groupOrderChanged).toEqual(['new-wave', 'early'])
  })

  it('fails when a movement has no content entry', async () => {
    await expect(runRefresh(fakeDeps(undefined, { movementContents: [] }))).rejects.toThrow(
      'Movement "new-wave" is not in content/movements.json',
    )
  })

  it('fails when the movement pioneers differ from content', async () => {
    const deps = fakeDeps(undefined, {
      movementContents: [{ ...content, pioneerIds: [801, 803] }],
    })
    await expect(runRefresh(deps)).rejects.toThrow(
      'Movement "new-wave" pioneers differ from content/movements.json; run the list update',
    )
  })

  it('accepts the same pioneers in another order', async () => {
    const deps = fakeDeps(undefined, {
      movementContents: [{ ...content, pioneerIds: [803, 801] }],
      movements: [makeMovement({ slug: 'new-wave', pioneerIds: [801, 803], filmIds: [1, 2, 3] })],
    })
    await expect(runRefresh(deps)).resolves.toBeDefined()
  })

  it('fails when a published film is not in the lock', async () => {
    const deps = fakeDeps(undefined, {
      publishedSlugs: new Set(['film-1-1960', 'film-2-1960', 'film-3-1961', 'stray-1999']),
    })
    await expect(runRefresh(deps)).rejects.toThrow(
      'Film stray-1999 is published but not in the lock; run the list update',
    )
  })

  it('fails when a removed person page has no name anywhere', async () => {
    const deps = fakeDeps(undefined, {
      personPages: [801, 803, 900, 950].map((tmdbId) => makePersonPage({ tmdbId })),
    })
    await expect(runRefresh(deps)).rejects.toThrow('Person 950 has a page but no name')
  })
})
