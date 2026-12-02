import { describe, expect, it } from 'vitest'
import { directorsDataBody, directorsDataFiles, directorsDataUrl } from './directors-data'
import { directorCardsSchema } from './schemas'

describe('static directors data', () => {
  it('serves one schema-valid file per locale', () => {
    expect(directorsDataFiles()).toEqual(['tr.json', 'en.json'])
    for (const file of directorsDataFiles())
      expect(directorCardsSchema.safeParse(directorsDataBody(file)).success, file).toBe(true)
    expect(directorsDataUrl('tr.json')).toBe('/directors-data/tr.json')
  })
  it('rejects unknown files', () => {
    expect(() => directorsDataBody('../people.json')).toThrow()
  })
})
