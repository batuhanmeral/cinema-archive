import { describe, expect, it, vi } from 'vitest'
import type { HttpClient } from '../lib/http'
import { fetchAwardCounts, fetchGenreQids, fetchPersonFacts, fetchTmdbIdsForQids } from './wikidata'

const uri = (qid: string) => ({ type: 'uri', value: `http://www.wikidata.org/entity/${qid}` })
const lit = (value: string) => ({ type: 'literal', value })

function fakeSparql(bindings: unknown[]) {
  return {
    getJson: vi.fn(),
    postFormJson: vi.fn().mockResolvedValue({ results: { bindings } }),
  } satisfies HttpClient
}

const oscar = { key: 'oscar', tr: 'Oscar', en: 'Oscar', qids: ['Q19020'] }

describe('fetchTmdbIdsForQids', () => {
  it('groups TMDB ids by QID', async () => {
    const http = fakeSparql([
      { item: uri('Q200437'), tmdb: lit('1398') },
      { item: uri('Q5'), tmdb: lit('10') },
      { item: uri('Q5'), tmdb: lit('11') },
    ])
    const ids = await fetchTmdbIdsForQids(http, ['Q200437', 'Q5'])
    expect(ids.get('Q200437')).toEqual([1398])
    expect(ids.get('Q5')).toEqual([10, 11])
  })

  it('sends one SPARQL request per batch', async () => {
    const http = fakeSparql([])
    await fetchTmdbIdsForQids(
      http,
      Array.from({ length: 301 }, (_, i) => `Q${i + 1}`),
    )
    expect(http.postFormJson).toHaveBeenCalledTimes(2)
  })

  it('ignores non-numeric tmdb values', async () => {
    const http = fakeSparql([
      { item: uri('Q5'), tmdb: lit('abc') },
      { item: uri('Q5'), tmdb: lit('12') },
    ])
    expect((await fetchTmdbIdsForQids(http, ['Q5'])).get('Q5')).toEqual([12])
  })

  it('throws on a malformed response, naming the request', async () => {
    const http = { getJson: vi.fn(), postFormJson: vi.fn().mockResolvedValue({ nope: 1 }) }
    await expect(fetchTmdbIdsForQids(http, ['Q5'])).rejects.toThrow(/Malformed.*Q5/)
  })

  it('rejects a QID that could inject SPARQL', async () => {
    const http = fakeSparql([])
    await expect(fetchTmdbIdsForQids(http, ['Q5 } ; DROP'])).rejects.toThrow(/Invalid QID/)
    expect(http.postFormJson).not.toHaveBeenCalled()
  })
})

describe('fetchAwardCounts', () => {
  it('counts distinct awards per group key', async () => {
    const http = fakeSparql([
      { tmdb: lit('275'), award: uri('Q41417'), group: uri('Q19020') },
      { tmdb: lit('275'), award: uri('Q103618'), group: uri('Q19020') },
      { tmdb: lit('275'), award: uri('Q103618'), group: uri('Q19020') },
    ])
    expect((await fetchAwardCounts(http, [275], [oscar])).get(275)).toEqual({ oscar: 2 })
  })

  it('counts an award matched through two QIDs of one group once', async () => {
    const cannes = { key: 'cannes', tr: 'Cannes', en: 'Cannes', qids: ['Q42369', 'Q179808'] }
    const http = fakeSparql([
      { tmdb: lit('1'), award: uri('Q1'), group: uri('Q42369') },
      { tmdb: lit('1'), award: uri('Q1'), group: uri('Q179808') },
    ])
    expect((await fetchAwardCounts(http, [1], [cannes])).get(1)).toEqual({ cannes: 1 })
  })

  it('orders award keys by the group order of awards.json, not by response order', async () => {
    const cannes = { key: 'cannes', tr: 'Cannes', en: 'Cannes', qids: ['Q42369'] }
    const http = fakeSparql([
      { tmdb: lit('1'), award: uri('Q2'), group: uri('Q42369') },
      { tmdb: lit('1'), award: uri('Q1'), group: uri('Q19020') },
    ])
    const awards = (await fetchAwardCounts(http, [1], [oscar, cannes])).get(1)
    expect(Object.keys(awards ?? {})).toEqual(['oscar', 'cannes'])
  })

  it('omits films without whitelisted awards', async () => {
    const http = fakeSparql([])
    expect((await fetchAwardCounts(http, [275], [oscar])).has(275)).toBe(false)
  })

  it('sends 2 requests for 201 ids', async () => {
    const http = fakeSparql([])
    await fetchAwardCounts(
      http,
      Array.from({ length: 201 }, (_, i) => i + 1),
      [oscar],
    )
    expect(http.postFormJson).toHaveBeenCalledTimes(2)
  })

  it('throws on a malformed response, naming the request', async () => {
    const http = { getJson: vi.fn(), postFormJson: vi.fn().mockResolvedValue({}) }
    await expect(fetchAwardCounts(http, [275], [oscar])).rejects.toThrow(/Malformed.*275/)
  })

  it('rejects invalid group QIDs and tmdb ids', async () => {
    const http = fakeSparql([])
    const bad = { ...oscar, qids: ['Q1 }'] }
    await expect(fetchAwardCounts(http, [275], [bad])).rejects.toThrow(/Invalid QID/)
    await expect(fetchAwardCounts(http, [-1], [oscar])).rejects.toThrow(/Invalid TMDB id/)
    expect(http.postFormJson).not.toHaveBeenCalled()
  })
})

describe('fetchGenreQids', () => {
  it('maps TMDB ids to sorted genre QIDs', async () => {
    const http = fakeSparql([
      { tmdb: lit('1398'), genre: uri('Q471839') },
      { tmdb: lit('1398'), genre: uri('Q130232') },
      { tmdb: lit('abc'), genre: uri('Q1') },
    ])
    const genres = await fetchGenreQids(http, [1398])
    expect(genres).toEqual(new Map([[1398, ['Q130232', 'Q471839']]]))
    const query = (http.postFormJson.mock.calls[0]?.[1] as { query: string }).query
    expect(query).toContain('wdt:P4947 ?tmdb ; wdt:P136 ?genre')
  })

  it('sends batches of 200', async () => {
    const http = fakeSparql([])
    await fetchGenreQids(
      http,
      Array.from({ length: 201 }, (_, i) => i + 1),
    )
    expect(http.postFormJson).toHaveBeenCalledTimes(2)
  })

  it('rejects an invalid TMDB id before any request', async () => {
    const http = fakeSparql([])
    await expect(fetchGenreQids(http, [0])).rejects.toThrow(/Invalid TMDB id/)
    expect(http.postFormJson).not.toHaveBeenCalled()
  })
})

const time = (date: string) => lit(`${date}T00:00:00Z`)

describe('fetchPersonFacts', () => {
  const facts = async (bindings: unknown[], id = 1) =>
    (await fetchPersonFacts(fakeSparql(bindings), [id])).get(id)

  it('derives the date string from the precision', async () => {
    for (const [precision, expected] of [
      ['11', '1930-12-03'],
      ['10', '1930-12'],
      ['9', '1930'],
    ] as const) {
      const row = { tmdb: lit('1'), born: time('1930-12-03'), bornPrecision: lit(precision) }
      expect((await facts([row]))?.born, precision).toBe(expected)
    }
  })

  it('drops dates coarser than a year and BCE years', async () => {
    const decade = { tmdb: lit('1'), born: time('1930-01-01'), bornPrecision: lit('8') }
    const bce = { tmdb: lit('1'), died: time('-0300-01-01'), diedPrecision: lit('9') }
    expect(await facts([decade, bce])).toMatchObject({ born: null, died: null })
  })

  it('prefers the finer precision, then the earliest date', async () => {
    const year = { tmdb: lit('1'), born: time('1930-01-01'), bornPrecision: lit('9') }
    const day = { tmdb: lit('1'), born: time('1931-05-06'), bornPrecision: lit('11') }
    const earlierDay = { tmdb: lit('1'), born: time('1931-02-03'), bornPrecision: lit('11') }
    expect((await facts([year, day]))?.born).toBe('1931-05-06')
    expect((await facts([day, year, earlierDay]))?.born).toBe('1931-02-03')
  })

  it('keeps the place with the lowest QID and falls back to the EN label for tr', async () => {
    const high = {
      tmdb: lit('1'),
      birthPlace: uri('Q90'),
      birthPlaceTr: lit('Yüksek'),
      birthPlaceEn: lit('High'),
    }
    const low = { tmdb: lit('1'), birthPlace: uri('Q7'), birthPlaceEn: lit('Lowtown') }
    expect((await facts([high, low]))?.birthPlace).toEqual({ tr: 'Lowtown', en: 'Lowtown' })
  })

  it('gives null for a place without any label', async () => {
    const row = { tmdb: lit('1'), deathPlace: uri('Q7') }
    expect((await facts([row]))?.deathPlace).toBeNull()
  })

  it('puts the birth country first, then orders by code', async () => {
    const rows = [
      { tmdb: lit('1'), country: uri('Q39'), countryCode: lit('CH'), birthCountryCode: lit('FR') },
      { tmdb: lit('1'), country: uri('Q142'), countryCode: lit('FR'), birthCountryCode: lit('FR') },
    ]
    expect((await facts(rows))?.countries).toEqual(['FR', 'CH'])
  })

  it('orders by code when the birth country is unknown', async () => {
    const rows = [
      { tmdb: lit('1'), country: uri('Q142'), countryCode: lit('FR') },
      { tmdb: lit('1'), country: uri('Q39'), countryCode: lit('CH') },
    ]
    expect((await facts(rows))?.countries).toEqual(['CH', 'FR'])
  })

  it('maps historical states without a code and skips unknown ones', async () => {
    const rows = [
      { tmdb: lit('1'), country: uri('Q15180') },
      { tmdb: lit('1'), country: uri('Q123456789') },
    ]
    expect((await facts(rows))?.countries).toEqual(['SU'])
  })

  it('merges two items of one TMDB id under the same rules', async () => {
    const rows = [
      { tmdb: lit('1'), born: time('1930-01-01'), bornPrecision: lit('9') },
      {
        tmdb: lit('1'),
        born: time('1930-04-05'),
        bornPrecision: lit('11'),
        country: uri('Q142'),
        countryCode: lit('FR'),
      },
    ]
    expect(await facts(rows)).toMatchObject({ born: '1930-04-05', countries: ['FR'] })
  })

  it('skips a binding with a non-numeric tmdb value', async () => {
    const row = { tmdb: lit('abc'), born: time('1930-01-01'), bornPrecision: lit('9') }
    expect((await fetchPersonFacts(fakeSparql([row]), [1])).size).toBe(0)
  })

  it('rejects an invalid TMDB id before any request', async () => {
    const http = fakeSparql([])
    await expect(fetchPersonFacts(http, [1, 0])).rejects.toThrow(/Invalid TMDB id/)
    expect(http.postFormJson).not.toHaveBeenCalled()
  })

  it('sends two requests per batch of 200', async () => {
    const http = fakeSparql([])
    await fetchPersonFacts(
      http,
      Array.from({ length: 201 }, (_, i) => i + 1),
    )
    expect(http.postFormJson).toHaveBeenCalledTimes(4)
  })

  it('returns people in TMDB id order', async () => {
    const row = (id: string) => ({
      tmdb: lit(id),
      born: time('1930-01-01'),
      bornPrecision: lit('9'),
    })
    const result = await fetchPersonFacts(fakeSparql([row('9'), row('2')]), [2, 9])
    expect([...result.keys()]).toEqual([2, 9])
  })
})
