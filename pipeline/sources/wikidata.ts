import { z } from 'zod'
import { WIKIDATA_SPARQL_URL } from '../config'
import type { HttpClient } from '../lib/http'
import type { AwardGroup, PersonPage } from '../../src/data/schemas'

const TMDB_BATCH_SIZE = 300
const AWARD_BATCH_SIZE = 200
const GENRE_BATCH_SIZE = 200
const PERSON_BATCH_SIZE = 200

const QID_PATTERN = /^Q\d+$/
const NUMERIC_PATTERN = /^\d+$/

const term = z.object({ value: z.string() })
const sparqlResponseSchema = z.object({
  results: z.object({ bindings: z.array(z.record(z.string(), term)) }),
})

// SPARQL'e yalnızca biçimi doğrulanmış değerler girer; enjeksiyon burada kesilir.
function assertQid(qid: string): void {
  if (!QID_PATTERN.test(qid)) throw new Error(`Invalid QID: ${JSON.stringify(qid)}`)
}

function assertTmdbId(id: number): void {
  if (!Number.isInteger(id) || id <= 0) throw new Error(`Invalid TMDB id: ${id}`)
}

const qidOf = (entityUri: string) => entityUri.slice(entityUri.lastIndexOf('/') + 1)

const batches = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  )

async function runQuery(http: HttpClient, query: string, label: string) {
  const parsed = sparqlResponseSchema.safeParse(
    await http.postFormJson(WIKIDATA_SPARQL_URL, { query, format: 'json' }),
  )
  if (!parsed.success) throw new Error(`Malformed Wikidata SPARQL response for ${label}`)
  return parsed.data.results.bindings
}

export async function fetchTmdbIdsForQids(
  http: HttpClient,
  qids: string[],
): Promise<Map<string, number[]>> {
  qids.forEach(assertQid)
  const result = new Map<string, number[]>()
  for (const batch of batches(qids, TMDB_BATCH_SIZE)) {
    const values = batch.map((qid) => `wd:${qid}`).join(' ')
    const query = `SELECT ?item ?tmdb WHERE { VALUES ?item { ${values} } ?item wdt:P4947 ?tmdb }`
    const label = `QIDs starting ${batch[0]}`
    for (const row of await runQuery(http, query, label)) {
      const { item, tmdb } = row
      // Wikidata'da P4947 değeri bazen sayısal olmayan kayıt içerir; atlanır.
      if (!item || !tmdb || !NUMERIC_PATTERN.test(tmdb.value)) continue
      const qid = qidOf(item.value)
      result.set(qid, [...(result.get(qid) ?? []), Number(tmdb.value)])
    }
  }
  return result
}

export async function fetchAwardCounts(
  http: HttpClient,
  tmdbIds: number[],
  groups: AwardGroup[],
): Promise<Map<number, Record<string, number>>> {
  tmdbIds.forEach(assertTmdbId)
  const groupQids = groups.flatMap((group) => group.qids)
  groupQids.forEach(assertQid)
  const keyByQid = new Map(groups.flatMap((g) => g.qids.map((qid) => [qid, g.key] as const)))
  const groupValues = groupQids.map((qid) => `wd:${qid}`).join(' ')

  // Aynı grubun iki QID'si üzerinden gelen ödül tek sayılsın diye küme tutulur.
  const awardsByFilm = new Map<number, Map<string, Set<string>>>()
  for (const batch of batches(tmdbIds, AWARD_BATCH_SIZE)) {
    const filmValues = batch.map((id) => `"${id}"`).join(' ')
    const query = `SELECT DISTINCT ?tmdb ?award ?group WHERE {
  VALUES ?tmdb { ${filmValues} }
  VALUES ?group { ${groupValues} }
  ?film wdt:P4947 ?tmdb ; wdt:P166 ?award .
  ?award (wdt:P31|wdt:P361)? ?group .
}`
    const label = `TMDB ids starting ${batch[0]}`
    for (const row of await runQuery(http, query, label)) {
      const { tmdb, award, group } = row
      if (!tmdb || !award || !group || !NUMERIC_PATTERN.test(tmdb.value)) continue
      const key = keyByQid.get(qidOf(group.value))
      if (!key) continue
      const film = Number(tmdb.value)
      const byKey = awardsByFilm.get(film) ?? new Map<string, Set<string>>()
      const awards = byKey.get(key) ?? new Set<string>()
      awards.add(award.value)
      byKey.set(key, awards)
      awardsByFilm.set(film, byKey)
    }
  }
  // Anahtarlar awards.json grup sırasıyla yazılır; yanıt sırası değişse de çıktı aynı kalır.
  const keyOrder = groups.map((group) => group.key)
  return new Map(
    [...awardsByFilm].map(([film, byKey]) => [
      film,
      Object.fromEntries(
        keyOrder.flatMap((key) => {
          const awards = byKey.get(key)
          return awards ? [[key, awards.size]] : []
        }),
      ),
    ]),
  )
}

const byQidNumber = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1))

export async function fetchGenreQids(
  http: HttpClient,
  tmdbIds: number[],
): Promise<Map<number, string[]>> {
  tmdbIds.forEach(assertTmdbId)
  const genresByFilm = new Map<number, Set<string>>()
  for (const batch of batches(tmdbIds, GENRE_BATCH_SIZE)) {
    const filmValues = batch.map((id) => `"${id}"`).join(' ')
    const query = `SELECT DISTINCT ?tmdb ?genre WHERE {
  VALUES ?tmdb { ${filmValues} }
  ?film wdt:P4947 ?tmdb ; wdt:P136 ?genre
}`
    for (const row of await runQuery(http, query, `TMDB ids starting ${batch[0]}`)) {
      const { tmdb, genre } = row
      if (!tmdb || !genre || !NUMERIC_PATTERN.test(tmdb.value)) continue
      const film = Number(tmdb.value)
      genresByFilm.set(film, (genresByFilm.get(film) ?? new Set()).add(qidOf(genre.value)))
    }
  }
  // Yanıt sırası değişse de çıktı aynı kalsın diye QID'ler sıralanır.
  return new Map([...genresByFilm].map(([film, genres]) => [film, [...genres].sort(byQidNumber)]))
}

// P297 değeri olmayan tarihî devletler; sitenin ülke adlarında zaten bulunan kodlara eşlenir.
export const HISTORICAL_COUNTRY_CODES: Record<string, string> = {
  Q15180: 'SU',
  Q33946: 'XC',
  Q36704: 'YU',
  Q16957: 'XG',
  Q713750: 'DE',
}

export type PersonFacts = Omit<PersonPage, 'tmdbId'>

const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/
const TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T/
const MIN_DATE_PRECISION = 9

type DateCandidate = { text: string; precision: number }

// Duyarlık 11 gün, 10 ay, 9 yıl; daha kaba değer ve M.Ö. yıllar (eksi işaretli) atılır.
function partialDate(time: string, precisionText: string): DateCandidate | null {
  const match = TIME_PATTERN.exec(time)
  if (!match || !NUMERIC_PATTERN.test(precisionText)) return null
  const precision = Number(precisionText)
  if (precision < MIN_DATE_PRECISION) return null
  const [, year, month, day] = match
  const parts = [year, month, day].slice(0, Math.min(precision, 11) - 8)
  return { text: parts.join('-'), precision: Math.min(precision, 11) }
}

// En ince duyarlık kazanır; eşitse en erken tarih (aynı duyarlıkta metin sıralaması tarih sırasıdır).
function betterDate(a: DateCandidate | undefined, b: DateCandidate): DateCandidate {
  if (!a) return b
  if (b.precision !== a.precision) return b.precision > a.precision ? b : a
  return b.text < a.text ? b : a
}

type PlaceCandidate = { qid: string; tr: string | null; en: string | null }

type PersonAccumulator = {
  born?: DateCandidate
  died?: DateCandidate
  birthPlaces: Map<string, PlaceCandidate>
  deathPlaces: Map<string, PlaceCandidate>
  countries: Map<string, string | null>
  birthCountryCodes: Set<string>
}

const newAccumulator = (): PersonAccumulator => ({
  birthPlaces: new Map(),
  deathPlaces: new Map(),
  countries: new Map(),
  birthCountryCodes: new Set(),
})

type Row = Record<string, { value: string }>

function addDate(acc: PersonAccumulator, key: 'born' | 'died', row: Row): void {
  const time = row[key]
  const precision = row[`${key}Precision`]
  if (!time || !precision) return
  const candidate = partialDate(time.value, precision.value)
  if (candidate) acc[key] = betterDate(acc[key], candidate)
}

function addPlace(places: Map<string, PlaceCandidate>, key: string, row: Row): void {
  const place = row[key]
  if (!place) return
  const qid = qidOf(place.value)
  if (!QID_PATTERN.test(qid)) return
  const known = places.get(qid) ?? { qid, tr: null, en: null }
  places.set(qid, {
    qid,
    tr: known.tr ?? row[`${key}Tr`]?.value ?? null,
    en: known.en ?? row[`${key}En`]?.value ?? null,
  })
}

// Birden çok yer varsa en düşük QID numarası; TR etiketi yoksa EN, hiç etiket yoksa null.
function chosenPlace(places: Map<string, PlaceCandidate>): PersonFacts['birthPlace'] {
  const labelled = [...places.values()]
    .filter((place) => place.tr || place.en)
    .sort((a, b) => byQidNumber(a.qid, b.qid))[0]
  if (!labelled) return null
  const tr = labelled.tr ?? (labelled.en as string)
  return { tr, en: labelled.en ?? tr }
}

function addCountry(acc: PersonAccumulator, row: Row): void {
  const { country, countryCode, birthCountryCode } = row
  if (birthCountryCode && COUNTRY_CODE_PATTERN.test(birthCountryCode.value)) {
    acc.birthCountryCodes.add(birthCountryCode.value)
  }
  if (!country) return
  const qid = qidOf(country.value)
  const code = countryCode?.value
  const known = acc.countries.get(qid) ?? null
  acc.countries.set(qid, known ?? (code && COUNTRY_CODE_PATTERN.test(code) ? code : null))
}

// Doğum ülkesi başa, kalanlar koda göre; bilinen kodu olmayan devlet atlanır.
function orderedCountries(acc: PersonAccumulator): string[] {
  const codes = new Set<string>()
  for (const [qid, code] of acc.countries) {
    const resolved = code ?? HISTORICAL_COUNTRY_CODES[qid]
    if (resolved) codes.add(resolved)
  }
  const birth = [...acc.birthCountryCodes].filter((code) => codes.has(code)).sort()[0]
  const rest = [...codes].filter((code) => code !== birth).sort()
  return birth ? [birth, ...rest] : rest
}

const personValues = (ids: number[]) => ids.map((id) => `"${id}"`).join(' ')

// Tarihler ve yerler tek, ülkeler ayrı sorgudadır; tek sorguda satırlar çarpılıp patlar.
const personDetailsQuery = (
  ids: number[],
) => `SELECT DISTINCT ?tmdb ?born ?bornPrecision ?died ?diedPrecision ?birthPlace ?birthPlaceTr ?birthPlaceEn ?deathPlace ?deathPlaceTr ?deathPlaceEn WHERE {
  VALUES ?tmdb { ${personValues(ids)} }
  ?item wdt:P4985 ?tmdb .
  OPTIONAL { ?item p:P569 ?bs . ?bs a wikibase:BestRank ; psv:P569 [ wikibase:timeValue ?born ; wikibase:timePrecision ?bornPrecision ] }
  OPTIONAL { ?item p:P570 ?ds . ?ds a wikibase:BestRank ; psv:P570 [ wikibase:timeValue ?died ; wikibase:timePrecision ?diedPrecision ] }
  OPTIONAL { ?item wdt:P19 ?birthPlace
    OPTIONAL { ?birthPlace rdfs:label ?birthPlaceTr FILTER(lang(?birthPlaceTr) = "tr") }
    OPTIONAL { ?birthPlace rdfs:label ?birthPlaceEn FILTER(lang(?birthPlaceEn) = "en") } }
  OPTIONAL { ?item wdt:P20 ?deathPlace
    OPTIONAL { ?deathPlace rdfs:label ?deathPlaceTr FILTER(lang(?deathPlaceTr) = "tr") }
    OPTIONAL { ?deathPlace rdfs:label ?deathPlaceEn FILTER(lang(?deathPlaceEn) = "en") } }
}`

const personCountriesQuery = (
  ids: number[],
) => `SELECT DISTINCT ?tmdb ?country ?countryCode ?birthCountryCode WHERE {
  VALUES ?tmdb { ${personValues(ids)} }
  ?item wdt:P4985 ?tmdb .
  OPTIONAL { ?item wdt:P27 ?country . OPTIONAL { ?country wdt:P297 ?countryCode } }
  OPTIONAL { ?item wdt:P19/wdt:P17/wdt:P297 ?birthCountryCode }
}`

export async function fetchPersonFacts(
  http: HttpClient,
  tmdbPersonIds: number[],
): Promise<Map<number, PersonFacts>> {
  tmdbPersonIds.forEach(assertTmdbId)
  const accumulators = new Map<number, PersonAccumulator>()
  const accumulatorOf = (row: Row): PersonAccumulator | null => {
    const { tmdb } = row
    if (!tmdb || !NUMERIC_PATTERN.test(tmdb.value)) return null
    const id = Number(tmdb.value)
    const acc = accumulators.get(id) ?? newAccumulator()
    accumulators.set(id, acc)
    return acc
  }

  for (const batch of batches(tmdbPersonIds, PERSON_BATCH_SIZE)) {
    const label = `person TMDB ids starting ${batch[0]}`
    for (const row of await runQuery(http, personDetailsQuery(batch), label)) {
      const acc = accumulatorOf(row)
      if (!acc) continue
      addDate(acc, 'born', row)
      addDate(acc, 'died', row)
      addPlace(acc.birthPlaces, 'birthPlace', row)
      addPlace(acc.deathPlaces, 'deathPlace', row)
    }
    for (const row of await runQuery(http, personCountriesQuery(batch), label)) {
      const acc = accumulatorOf(row)
      if (acc) addCountry(acc, row)
    }
  }

  return new Map(
    [...accumulators]
      .sort(([a], [b]) => a - b)
      .map(([id, acc]) => [
        id,
        {
          born: acc.born?.text ?? null,
          died: acc.died?.text ?? null,
          birthPlace: chosenPlace(acc.birthPlaces),
          deathPlace: chosenPlace(acc.deathPlaces),
          countries: orderedCountries(acc),
        },
      ]),
  )
}
