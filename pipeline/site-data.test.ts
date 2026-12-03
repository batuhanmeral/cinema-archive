import { describe, expect, it } from 'vitest'
import { makeFilm } from '../src/data/fixtures'
import type { LockFile } from './schemas'
import { buildPersonData, keywordStats, sortIdsByYear, toFilms } from './site-data'
import type { TmdbMovie } from './sources/tmdb'

function movie(id: number, overrides: Partial<TmdbMovie> = {}): TmdbMovie {
  return {
    id,
    title: `Film ${id}`,
    original_title: `Film ${id}`,
    overview: 'Overview.',
    release_date: '1960-01-01',
    runtime: 90,
    adult: false,
    vote_count: 100,
    poster_path: null,
    genres: [],
    production_countries: [{ iso_3166_1: 'FR' }],
    spoken_languages: [{ iso_639_1: 'fr' }],
    production_companies: [],
    credits: {
      cast: [{ id: 900, name: 'Actor 900', character: 'A', order: 0, profile_path: null }],
      crew: [{ id: 800 + id, name: `Director ${id}`, job: 'Director', profile_path: null }],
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
    { tmdbId: 1, slug: 'b-film-1960', sources: ['cult-list'], addedAt: '2026-10-30' },
    { tmdbId: 2, slug: 'a-film-1960', sources: ['movement:x'], addedAt: '2026-10-30' },
  ],
}

describe('toFilms', () => {
  it('takes slug and sources from the lock, awards from the map, and sorts by slug', () => {
    const films = toFilms([movie(1), movie(2)], lock, new Map([[1, { oscar: 2 }]]))
    expect(films.map((film) => [film.slug, film.sources, film.awards])).toEqual([
      ['a-film-1960', ['movement:x'], {}],
      ['b-film-1960', ['cult-list'], { oscar: 2 }],
    ])
  })

  it('throws for a movie that is not in the lock', () => {
    expect(() => toFilms([movie(3)], lock, new Map())).toThrow('TMDB movie 3 is not in the lock')
  })
})

describe('keywordStats', () => {
  it('counts films per keyword, most used first, then by id', () => {
    const tagged = (id: number, ids: number[]) =>
      movie(id, { keywords: { keywords: ids.map((k) => ({ id: k, name: `k${k}` })) } })
    expect(keywordStats([tagged(1, [7, 5]), tagged(2, [5])])).toEqual([
      { id: 5, name: 'k5', films: 2 },
      { id: 7, name: 'k7', films: 1 },
    ])
  })
})

describe('buildPersonData', () => {
  it('asks facts for page-worthy people in id order and writes empty pages when none exist', async () => {
    const movies = [movie(1), movie(2)]
    const films = toFilms(movies, lock, new Map())
    const asked: number[][] = []
    const { people, personPages } = await buildPersonData(films, movies, null, async (ids) => {
      asked.push(ids)
      return new Map([
        [801, { born: '1930', died: null, birthPlace: null, deathPlace: null, countries: [] }],
      ])
    })
    expect(asked).toEqual([[801, 802]])
    expect(people.map((person) => [person.tmdbId, person.slug])).toEqual([
      [801, 'director-1'],
      [802, 'director-2'],
      [900, null],
    ])
    expect(personPages).toEqual([
      { tmdbId: 801, born: '1930', died: null, birthPlace: null, deathPlace: null, countries: [] },
      { tmdbId: 802, born: null, died: null, birthPlace: null, deathPlace: null, countries: [] },
    ])
  })
})

describe('sortIdsByYear', () => {
  const films = [
    makeFilm({ tmdbId: 1, slug: 'one', year: 1961 }),
    makeFilm({ tmdbId: 2, slug: 'two', year: 1960 }),
    makeFilm({ tmdbId: 3, slug: 'three', year: 1960 }),
  ]

  it('orders by year, then by TMDB id', () => {
    expect(sortIdsByYear([3, 1, 2], films)).toEqual([2, 3, 1])
  })

  it('throws for an id without a film file', () => {
    expect(() => sortIdsByYear([1, 9], films)).toThrow('Group film 9 has no film file')
  })
})
