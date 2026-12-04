import type { Film, Person, PersonPage } from '../src/data/schemas'
import { buildPeople, pageWorthyIds } from './people'
import type { KeywordStat, LockFile } from './schemas'
import type { TmdbMovie } from './sources/tmdb'
import type { PersonFacts } from './sources/wikidata'
import { collectPeople, toFilm } from './transform/film'

// Liste güncellemesi (import) ve aylık yenileme (refresh) aynı film ve kişi dosyalarını üretir.

export function requireMovie(movie: TmdbMovie | null, id: number): TmdbMovie {
  if (!movie) throw new Error(`TMDB movie ${id} no longer exists but is in the lock`)
  return movie
}

// Slug ve kaynaklar kilitten gelir; dosyalar slug sırasıyla yazılır.
export function toFilms(
  movies: TmdbMovie[],
  lock: LockFile,
  awards: Map<number, Record<string, number>>,
): Film[] {
  const entryById = new Map(lock.films.map((entry) => [entry.tmdbId, entry]))
  return movies
    .map((movie) => {
      const entry = entryById.get(movie.id)
      if (!entry) throw new Error(`TMDB movie ${movie.id} is not in the lock`)
      return toFilm(movie, {
        slug: entry.slug,
        sources: entry.sources,
        awards: awards.get(movie.id) ?? {},
      })
    })
    .sort((a, b) => a.slug.localeCompare(b.slug))
}

export async function buildPersonData(
  films: Film[],
  movies: TmdbMovie[],
  prevPeople: Person[] | null,
  personFacts: (ids: number[]) => Promise<Map<number, PersonFacts>>,
): Promise<{ people: Person[]; personPages: PersonPage[] }> {
  const refs = new Map<number, { name: string; profilePath: string | null }>()
  for (const movie of movies) {
    for (const [id, ref] of collectPeople(movie)) if (!refs.has(id)) refs.set(id, ref)
  }
  const people = buildPeople(films, refs, prevPeople)
  // Sayfa hak eden her kişi dosyada yer alır; Wikidata'da olgusu yoksa boş kayıtla.
  const pageIds = [...pageWorthyIds(films)].sort((a, b) => a - b)
  const facts = await personFacts(pageIds)
  const personPages = pageIds.map((tmdbId): PersonPage => {
    const found = facts.get(tmdbId)
    return found
      ? { tmdbId, ...found }
      : { tmdbId, born: null, died: null, birthPlace: null, deathPlace: null, countries: [] }
  })
  return { people, personPages }
}

export function keywordStats(movies: TmdbMovie[]): KeywordStat[] {
  const stats = new Map<number, KeywordStat>()
  for (const movie of movies) {
    for (const { id, name } of movie.keywords.keywords) {
      const stat = stats.get(id) ?? { id, name, films: 0 }
      stats.set(id, { ...stat, films: stat.films + 1 })
    }
  }
  return [...stats.values()].sort((a, b) => b.films - a.films || a.id - b.id)
}

// Grup sırası: yıl, sonra TMDB kimliği (import'un akım ve koleksiyon sırasıyla aynı).
export function sortIdsByYear(ids: number[], films: Film[]): number[] {
  const yearById = new Map(films.map((film) => [film.tmdbId, film.year]))
  const year = (id: number) => {
    const found = yearById.get(id)
    if (found === undefined) throw new Error(`Group film ${id} has no film file`)
    return found
  }
  return ids
    .map((id) => ({ id, year: year(id) }))
    .sort((a, b) => a.year - b.year || a.id - b.id)
    .map(({ id }) => id)
}
