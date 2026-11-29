import { archiveIndexSchema, filmSlugsSchema, searchPeopleSchema } from '@/features/archive/schemas'
import { FILM_SLUGS_URL, PEOPLE_URL, archiveIndexUrl } from '@/features/archive/urls'
import type { Locale } from '@/lib/i18n/locale'
import type { ArchiveIndex, SearchPerson } from '@/features/archive/schemas'
import type { Matcher } from './matcher'

export type SearchData = { index: ArchiveIndex; people: SearchPerson[]; matcher: Matcher }

const indexCache = new Map<Locale, Promise<ArchiveIndex>>()
const dataCache = new Map<string, Promise<SearchData>>()
let peoplePromise: Promise<SearchPerson[]> | null = null

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`)
  return response.json()
}

async function fetchIndex(locale: Locale): Promise<ArchiveIndex> {
  const parsed = archiveIndexSchema.safeParse(await fetchJson(archiveIndexUrl(locale)))
  if (!parsed.success) throw new Error('Malformed archive index')
  return parsed.data
}

async function fetchPeople(): Promise<SearchPerson[]> {
  const parsed = searchPeopleSchema.safeParse(await fetchJson(PEOPLE_URL))
  if (!parsed.success) throw new Error('Malformed people index')
  return parsed.data
}

// Başarısız yükleme önbellekte kalmaz; sonraki odakta yeniden denenir.
function memo<K, V>(cache: Map<K, Promise<V>>, key: K, start: () => Promise<V>): Promise<V> {
  const cached = cache.get(key)
  if (cached) return cached
  const promise = start()
  cache.set(key, promise)
  promise.catch(() => {
    if (cache.get(key) === promise) cache.delete(key)
  })
  return promise
}

function loadPeople(): Promise<SearchPerson[]> {
  if (peoplePromise) return peoplePromise
  const promise = fetchPeople()
  peoplePromise = promise
  promise.catch(() => {
    if (peoplePromise === promise) peoplePromise = null
  })
  return promise
}

async function load(locale: Locale, withPeople: boolean): Promise<SearchData> {
  const [index, people, { createMatcher }] = await Promise.all([
    memo(indexCache, locale, () => fetchIndex(locale)),
    withPeople ? loadPeople() : Promise.resolve([]),
    import('./matcher'),
  ])
  return { index, people, matcher: createMatcher(index, people) }
}

// Kişi dizini yalnızca gezinme çubuğu aramasında istenir; arşiv sayfası people.json'u çekmez.
export function loadSearchData(
  locale: Locale,
  { people = false }: { people?: boolean } = {},
): Promise<SearchData> {
  return memo(dataCache, `${locale}:${people}`, () => load(locale, people))
}

let slugsPromise: Promise<string[]> | null = null

async function fetchFilmSlugs(): Promise<string[]> {
  const parsed = filmSlugsSchema.safeParse(await fetchJson(FILM_SLUGS_URL))
  if (!parsed.success) throw new Error('Malformed film slug list')
  return parsed.data
}

export function loadFilmSlugs(): Promise<string[]> {
  if (slugsPromise) return slugsPromise
  const promise = fetchFilmSlugs()
  slugsPromise = promise
  // Başarısız yükleme önbellekte kalmaz; sonraki çağrıda yeniden denenir.
  promise.catch(() => {
    if (slugsPromise === promise) slugsPromise = null
  })
  return promise
}
