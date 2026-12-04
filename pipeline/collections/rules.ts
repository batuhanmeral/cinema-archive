import type { Collection, Film } from '../../src/data/schemas'
import type { CollectionContent, CollectionRule } from '../schemas'

export type CollectionFacts = {
  wikidataGenres: ReadonlySet<string>
  categories: ReadonlySet<string>
  articles: ReadonlySet<string>
}

// Sahip kararı (2026-11-05): büyük koleksiyonlar en çok oy alan 100 filme indirilir.
export const COLLECTION_MAX_FILMS = 100

const anyIn = <T>(wanted: readonly T[], has: (value: T) => boolean) => wanted.some(has)

export function matchesRule(rule: CollectionRule, film: Film, facts: CollectionFacts): boolean {
  if (rule.excludeTmdbIds?.includes(film.tmdbId)) return false
  if (rule.years && (film.year < rule.years.start || film.year > rule.years.end)) return false
  if (rule.countries && !anyIn(rule.countries, (c) => film.countries.includes(c))) return false
  if (rule.tmdbGenres && !anyIn(rule.tmdbGenres, (g) => film.genreIds.includes(g))) return false
  if (rule.sources && !anyIn(rule.sources, (s) => film.sources.includes(s))) return false
  if (rule.wikidataGenres && !anyIn(rule.wikidataGenres, (q) => facts.wikidataGenres.has(q))) {
    return false
  }
  if (
    rule.wikipediaCategories &&
    !anyIn(rule.wikipediaCategories, (c) => facts.categories.has(c))
  ) {
    return false
  }
  if (rule.wikipediaArticles && !anyIn(rule.wikipediaArticles, (a) => facts.articles.has(a))) {
    return false
  }
  return true
}

const byVotes = (a: Film, b: Film) => b.voteCount - a.voteCount || a.tmdbId - b.tmdbId
const byYear = (a: Film, b: Film) => a.year - b.year || a.tmdbId - b.tmdbId

// El listesi filmleri her zaman üyedir (yayında ve dışlanmamışsa); kalan yer oya göre dolar.
export function buildCollections(
  contents: CollectionContent[],
  films: Film[],
  factsOf: (tmdbId: number) => CollectionFacts,
  handIds: ReadonlyMap<string, number[]> = new Map(),
): { collections: Collection[]; sizes: Map<string, number> } {
  const collections: Collection[] = []
  const sizes = new Map<string, number>()
  for (const { slug, name, rule, coverTmdbId } of contents) {
    const hand = new Set(handIds.get(slug) ?? [])
    const excluded = new Set(rule.excludeTmdbIds ?? [])
    const handFilms = films.filter((film) => hand.has(film.tmdbId) && !excluded.has(film.tmdbId))
    const ruleFilms = films.filter(
      (film) => !hand.has(film.tmdbId) && matchesRule(rule, film, factsOf(film.tmdbId)),
    )
    const room = Math.max(COLLECTION_MAX_FILMS - handFilms.length, 0)
    const filmIds = [...handFilms, ...ruleFilms.sort(byVotes).slice(0, room)]
      .sort(byYear)
      .map((film) => film.tmdbId)
    sizes.set(slug, handFilms.length + ruleFilms.length)
    if (coverTmdbId !== undefined && !filmIds.includes(coverTmdbId)) {
      throw new Error(`Collection "${slug}" cover ${coverTmdbId} is not one of its films`)
    }
    if (filmIds.length > 0) {
      collections.push({ slug, name, filmIds, ...(coverTmdbId !== undefined && { coverTmdbId }) })
    }
  }
  return { collections, sizes }
}

export const rulesNeedWikidataGenres = (contents: CollectionContent[]): boolean =>
  contents.some(({ rule }) => rule.wikidataGenres !== undefined)

export const ruleCategories = (contents: CollectionContent[]): string[] => [
  ...new Set(contents.flatMap(({ rule }) => rule.wikipediaCategories ?? [])),
]

export const ruleArticles = (contents: CollectionContent[]): string[] => [
  ...new Set(contents.flatMap(({ rule }) => rule.wikipediaArticles ?? [])),
]
