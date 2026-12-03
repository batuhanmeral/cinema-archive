import { describe, expect, it } from 'vitest'
import type { HttpClient, HttpClientOptions } from './lib/http'
import { createRefreshClients } from './refresh-clients'

describe('createRefreshClients', () => {
  it('never uses the HTTP cache and gives the token only to TMDB', () => {
    const created: HttpClientOptions[] = []
    const create = (options: HttpClientOptions): HttpClient => {
      created.push(options)
      return { getJson: async () => null, postFormJson: async () => null }
    }
    const clients = createRefreshClients(
      { tmdbAccessToken: 'test-token', siteUrl: 'https://sinemaarsivi.com' },
      create,
    )
    expect(Object.keys(clients)).toEqual(['tmdb', 'wikidata'])
    expect(created).toHaveLength(2)
    expect(created.every((options) => options.cacheDir === null)).toBe(true)
    expect(created[0]!.headers).toEqual({ Authorization: 'Bearer test-token' })
    expect(created[1]!.headers).toBeUndefined()
    expect(JSON.stringify(created[1])).not.toContain('test-token')
  })
})
