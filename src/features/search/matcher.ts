import Fuse from 'fuse.js'
import type {
  ArchiveFilm,
  ArchiveGroup,
  ArchiveIndex,
  SearchPerson,
} from '@/features/archive/schemas'
import { normalizeText } from '@/lib/normalize-text'

export type FilmHit = { film: ArchiveFilm; score: number }
export type GroupHit = { group: ArchiveGroup; score: number }
export type PersonHit = { person: SearchPerson; score: number }
export type Matcher = {
  people(query: string): PersonHit[]
  films(query: string): FilmHit[]
  groups(query: string): GroupHit[]
}

type FilmDoc = {
  film: ArchiveFilm
  title: string
  otherTitle: string
  originalTitle: string
  directors: string[]
}
type PersonDoc = { person: SearchPerson; name: string }
type GroupDoc = { group: ArchiveGroup; name: string; otherName: string }

const MIN_LENGTH = 2
const BASE = {
  includeScore: true,
  ignoreLocation: true,
  threshold: 0.3,
  minMatchCharLength: MIN_LENGTH,
}

export function createMatcher(index: ArchiveIndex, people: SearchPerson[] = []): Matcher {
  const filmDocs: FilmDoc[] = index.films.map((film) => ({
    film,
    title: normalizeText(film.title),
    otherTitle: normalizeText(film.otherTitle),
    originalTitle: normalizeText(film.originalTitle),
    directors: film.directors.map(normalizeText),
  }))
  const groupDocs: GroupDoc[] = index.groups.map((group) => ({
    group,
    name: normalizeText(group.name),
    otherName: normalizeText(group.otherName),
  }))
  const personDocs: PersonDoc[] = people.map((person) => ({
    person,
    name: normalizeText(person.name),
  }))
  const filmFuse = new Fuse(filmDocs, {
    ...BASE,
    keys: [
      { name: 'title', weight: 1 },
      { name: 'otherTitle', weight: 1 },
      { name: 'originalTitle', weight: 1 },
      { name: 'directors', weight: 0.5 },
    ],
  })
  const groupFuse = new Fuse(groupDocs, { ...BASE, keys: ['name', 'otherName'] })
  const personFuse = new Fuse(personDocs, { ...BASE, keys: ['name'] })

  return {
    people(query) {
      const q = normalizeText(query)
      if (q.length < MIN_LENGTH) return []
      // Eşit puanda film sayısı fazla olan öne geçer.
      return personFuse
        .search(q)
        .map((r) => ({ person: r.item.person, score: r.score ?? 1 }))
        .sort((a, b) => a.score - b.score || b.person.films - a.person.films)
    },
    films(query) {
      const q = normalizeText(query)
      if (q.length < MIN_LENGTH) return []
      return filmFuse.search(q).map((r) => ({ film: r.item.film, score: r.score ?? 1 }))
    },
    groups(query) {
      const q = normalizeText(query)
      if (q.length < MIN_LENGTH) return []
      return groupFuse.search(q).map((r) => ({ group: r.item.group, score: r.score ?? 1 }))
    },
  }
}
