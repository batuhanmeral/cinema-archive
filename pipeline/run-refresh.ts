import type { Collection, Film, Genre, Movement, Person, PersonPage } from '../src/data/schemas'
import { createMovieLoader } from './match/rows'
import { assertPioneers } from './movements/gather'
import type { KeywordStat, LockFile, MovementContent, RefreshReport } from './schemas'
import { buildPersonData, keywordStats, requireMovie, sortIdsByYear, toFilms } from './site-data'
import type { TmdbMovie } from './sources/tmdb'
import type { PersonFacts } from './sources/wikidata'

export type RefreshDeps = {
  fetchMovie(id: number): Promise<TmdbMovie>
  awardCounts(ids: number[]): Promise<Map<number, Record<string, number>>>
  fetchGenres(): Promise<Genre[]>
  personFacts(ids: number[]): Promise<Map<number, PersonFacts>>
  movementContents: MovementContent[]
  lock: LockFile
  publishedSlugs: Set<string>
  people: Person[]
  personPages: PersonPage[]
  movements: Movement[]
  collections: Collection[]
  now: string
}

export type RefreshOutput = {
  films: Film[]
  people: Person[]
  personPages: PersonPage[]
  genres: Genre[]
  keywords: KeywordStat[]
  movements: Movement[]
  collections: Collection[]
  report: RefreshReport
}

// Yayındaki film kümesi değişecekse yenileme durur; bunu liste güncellemesi yapar (ADR-005).
function assertAdultFlags(deps: RefreshDeps, movies: TmdbMovie[]): void {
  deps.lock.films.forEach((entry, i) => {
    const adult = movies[i]!.adult
    const published = deps.publishedSlugs.has(entry.slug)
    if (published && adult) {
      throw new Error(`Film ${entry.slug} is now flagged adult; run the list update`)
    }
    if (!published && !adult) {
      throw new Error(`Film ${entry.slug} is no longer flagged adult; run the list update`)
    }
  })
}

const sameOrder = (a: number[], b: number[]) => a.every((id, i) => id === b[i])

function pageRefs(pages: PersonPage[], except: PersonPage[], people: Person[]) {
  const skip = new Set(except.map((page) => page.tmdbId))
  const nameById = new Map(people.map((person) => [person.tmdbId, person.name]))
  return pages
    .filter((page) => !skip.has(page.tmdbId))
    .map(({ tmdbId }) => ({ tmdbId, name: nameById.get(tmdbId) ?? String(tmdbId) }))
}

// Üyeliği koruyan yenileme: kilit, slug'lar ve grupların film kümeleri aynı kalır; yalnızca
// TMDB ve Wikidata değerleri tazelenir ve gruplar yeni yıllara göre yeniden sıralanır.
export async function runRefresh(deps: RefreshDeps): Promise<RefreshOutput> {
  const load = createMovieLoader(deps.fetchMovie)
  const movies = await Promise.all(
    deps.lock.films.map(async (entry) => requireMovie(await load(entry.tmdbId), entry.tmdbId)),
  )
  assertAdultFlags(deps, movies)
  const publishable = movies.filter((movie) => !movie.adult)
  const awards = await deps.awardCounts(publishable.map((movie) => movie.id))
  const films = toFilms(publishable, deps.lock, awards)
  const filmById = new Map(films.map((film) => [film.tmdbId, film]))

  const groupOrderChanged: string[] = []
  const resort = <T extends { slug: string; filmIds: number[] }>(group: T): T => {
    const filmIds = sortIdsByYear(group.filmIds, films)
    if (!sameOrder(filmIds, group.filmIds)) groupOrderChanged.push(group.slug)
    return { ...group, filmIds }
  }
  const movements = deps.movements.map((movement) => {
    const content = deps.movementContents.find((entry) => entry.slug === movement.slug)
    if (!content) throw new Error(`Movement "${movement.slug}" is not in content/movements.json`)
    const sorted = resort(movement)
    assertPioneers(
      content,
      sorted.filmIds.map((id) => filmById.get(id)!),
    )
    return sorted
  })
  const collections = deps.collections.map(resort)

  const { people, personPages } = await buildPersonData(
    films,
    publishable,
    deps.people,
    deps.personFacts,
  )
  const report: RefreshReport = {
    generatedAt: deps.now,
    counts: { films: films.length, personPages: personPages.length },
    personPagesAdded: pageRefs(personPages, deps.personPages, people),
    personPagesRemoved: pageRefs(deps.personPages, personPages, people),
    groupOrderChanged,
  }
  return {
    films,
    people,
    personPages,
    genres: await deps.fetchGenres(),
    keywords: keywordStats(publishable),
    movements,
    collections,
    report,
  }
}
