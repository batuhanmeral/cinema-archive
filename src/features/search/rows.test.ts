import { describe, expect, it } from 'vitest'
import type { ArchiveFilm, ArchiveGroup, SearchPerson } from '@/features/archive/schemas'
import type { Matcher } from './matcher'
import { buildDropdownRows } from './rows'

const film = (i: number): ArchiveFilm => ({
  slug: `film-${i}`,
  title: `Film ${i}`,
  otherTitle: `Other ${i}`,
  originalTitle: `Original ${i}`,
  year: 1960 + i,
  directors: ['Someone'],
  poster: i === 0 ? '/poster.jpg' : null,
  genres: [],
  themes: [],
  countries: [],
  languages: [],
  votes: 0,
})
const group = (kind: ArchiveGroup['kind'], i: number, filmCount: number): ArchiveGroup => ({
  kind,
  slug: `${kind}-${i}`,
  name: `${kind} ${i}`,
  otherName: `${kind} other ${i}`,
  filmCount,
  image: '/image.jpg',
})

const person = (i: number, role: SearchPerson['role'], films: number): SearchPerson => ({
  slug: `person-${i}`,
  name: `Person ${i}`,
  role,
  films,
  image: i === 1 ? '/face.jpg' : null,
})

function stub(films: ArchiveFilm[], groups: ArchiveGroup[], people: SearchPerson[] = []): Matcher {
  return {
    people: () => people.map((p, i) => ({ person: p, score: i / 100 })),
    films: () => films.map((f, i) => ({ film: f, score: i / 100 })),
    groups: () => groups.map((g, i) => ({ group: g, score: i / 100 })),
  }
}

const tenFilms = Array.from({ length: 10 }, (_, i) => film(i))
const mixed = [
  group('movement', 1, 22),
  group('collection', 1, 31),
  group('movement', 2, 18),
  group('collection', 2, 40),
  group('movement', 3, 16),
  group('collection', 3, 12),
]

describe('buildDropdownRows', () => {
  it('takes up to two movements, two collections, then films', () => {
    const result = buildDropdownRows(stub(tenFilms, mixed), 'godard', 'tr')
    expect(result.rows.map((row) => `${row.kind}:${row.title}`)).toEqual([
      'movement:movement 1',
      'movement:movement 2',
      'collection:collection 1',
      'collection:collection 2',
      'film:Film 0',
      'film:Film 1',
    ])
    expect(result.filmTotal).toBe(10)
    expect(result.archiveHref).toBe('/archive?q=godard')
  })

  it('writes type lines, links and images', () => {
    const { rows } = buildDropdownRows(stub(tenFilms, mixed), 'godard', 'tr')
    expect(rows[0]).toEqual({
      kind: 'movement',
      href: '/movement/movement-1',
      title: 'movement 1',
      typeLine: 'Akım · 22 film',
      image: '/image.jpg',
    })
    expect(rows[2]!.typeLine).toBe('Koleksiyon · 31 film')
    expect(rows[2]!.href).toBe('/collection/collection-1')
    expect(rows[4]).toEqual({
      kind: 'film',
      href: '/film/film-0',
      title: 'Film 0',
      typeLine: 'Film · 1960',
      image: '/poster.jpg',
    })
  })

  it('fills all six rows with films when no group matches', () => {
    const { rows } = buildDropdownRows(stub(tenFilms, []), 'film', 'en')
    expect(rows).toHaveLength(6)
    expect(rows.every((row) => row.kind === 'film')).toBe(true)
    expect(rows[0]!.href).toBe('/en/film/film-0')
  })

  it('has no archive link without film hits', () => {
    const result = buildDropdownRows(stub([], []), 'zzzz', 'tr')
    expect(result).toEqual({ rows: [], filmTotal: 0, archiveHref: null })
  })

  it('keeps group rows but no archive link when only groups match', () => {
    const result = buildDropdownRows(stub([], mixed.slice(0, 1)), 'yeni dalga', 'tr')
    expect(result.rows).toHaveLength(1)
    expect(result.archiveHref).toBeNull()
  })

  it('returns nothing below two normalised characters', () => {
    expect(buildDropdownRows(stub(tenFilms, mixed), 'a', 'tr').rows).toEqual([])
    expect(buildDropdownRows(stub(tenFilms, mixed), ' ’a! ', 'tr').rows).toEqual([])
  })

  it('cleans the query in the archive link', () => {
    const result = buildDropdownRows(stub(tenFilms, []), '  iz sürücü ', 'en')
    expect(result.archiveHref).toBe('/en/archive?q=iz%20s%C3%BCr%C3%BCc%C3%BC')
  })

  it('puts up to two people first, then movements, collections, films', () => {
    const people = [person(1, 'director', 9), person(2, 'actor', 12), person(3, 'actor', 4)]
    const { rows, filmTotal } = buildDropdownRows(stub(tenFilms, mixed, people), 'godard', 'tr')
    expect(rows.map((row) => `${row.kind}:${row.title}`)).toEqual([
      'person:Person 1',
      'person:Person 2',
      'movement:movement 1',
      'movement:movement 2',
      'collection:collection 1',
      'collection:collection 2',
    ])
    expect(filmTotal).toBe(10)
  })

  it('writes person type lines, links and images', () => {
    const people = [person(1, 'director', 9), person(2, 'actor', 12)]
    const tr = buildDropdownRows(stub(tenFilms, [], people), 'godard', 'tr').rows
    expect(tr[0]).toEqual({
      kind: 'person',
      href: '/person/person-1',
      title: 'Person 1',
      typeLine: 'Yönetmen · 9 film',
      image: '/face.jpg',
    })
    expect(tr[1]!.typeLine).toBe('Oyuncu · 12 film')
    expect(tr[1]!.image).toBeNull()
    const en = buildDropdownRows(stub(tenFilms, [], people), 'godard', 'en').rows
    expect(en[0]!.typeLine).toBe('Director · 9 films')
    expect(en[1]!.typeLine).toBe('Actor · 12 films')
    expect(en[1]!.href).toBe('/en/person/person-2')
    expect(en.slice(2).every((row) => row.kind === 'film')).toBe(true)
    expect(en).toHaveLength(6)
  })

  it('keeps a person row without an archive link when only people match', () => {
    const result = buildDropdownRows(stub([], [], [person(1, 'actor', 1)]), 'person', 'en')
    expect(result.rows[0]!.typeLine).toBe('Actor · 1 film')
    expect(result.archiveHref).toBeNull()
  })
})
