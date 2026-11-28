import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { makeCollection, makeFilm, makeMovement, makePerson, makePersonPage } from '@/data/fixtures'
import { createDataStore } from './data'

let root: string
let dirs: { dataDir: string; contentDir: string }

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, JSON.stringify(value))
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'data-store-'))
  dirs = { dataDir: join(root, 'data'), contentDir: join(root, 'content') }
  mkdirSync(join(dirs.dataDir, 'films'), { recursive: true })
  mkdirSync(dirs.contentDir)
  writeJson(join(dirs.dataDir, 'films', 'stalker-1979.json'), makeFilm())
  writeJson(join(dirs.dataDir, 'people.json'), [
    makePerson(),
    makePerson({ tmdbId: 2, name: 'Two', slug: 'two' }),
  ])
  writeJson(join(dirs.dataDir, 'person-pages.json'), [makePersonPage()])
  writeJson(join(dirs.contentDir, 'person-fact-fixes.json'), [])
  writeJson(join(dirs.dataDir, 'genres.json'), [
    { id: 878, tr: 'Bilim-Kurgu', en: 'Science Fiction' },
  ])
  writeJson(join(dirs.contentDir, 'themes.json'), [
    { keywordId: 4565, name: 'dystopia', tr: 'Distopya', en: 'Dystopia' },
  ])
  writeJson(join(dirs.dataDir, 'movements.json'), [
    makeMovement({ slug: 'b-wave', filmIds: [1398, 5] }),
    makeMovement({ slug: 'a-wave', filmIds: [1398] }),
  ])
  writeJson(join(dirs.dataDir, 'collections.json'), [makeCollection()])
  writeJson(join(dirs.contentDir, 'awards.json'), [
    { key: 'oscar', tr: 'Oscar', en: 'Oscar', qids: ['Q19020'] },
  ])
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('createDataStore', () => {
  it('finds a film by slug', () => {
    const store = createDataStore(dirs)
    expect(store.filmBySlug('stalker-1979')?.title.en).toBe('Stalker')
    expect(store.filmBySlug('missing-2000')).toBeUndefined()
    expect(store.filmBySlug('../people')).toBeUndefined()
  })

  it('lists films sorted by slug', () => {
    writeJson(join(dirs.dataDir, 'films', 'alien-1979.json'), makeFilm({ slug: 'alien-1979' }))
    expect(
      createDataStore(dirs)
        .films()
        .map((film) => film.slug),
    ).toEqual(['alien-1979', 'stalker-1979'])
  })

  it('maps people, genres and themes by id and keeps award group order', () => {
    const store = createDataStore(dirs)
    expect(store.people().get(8452)?.name).toBe('Andrei Tarkovsky')
    expect(store.genres().get(878)?.tr).toBe('Bilim-Kurgu')
    expect(store.themes().get(4565)?.en).toBe('Dystopia')
    expect(store.awardGroups().map((group) => group.key)).toEqual(['oscar'])
  })

  it('throws naming the file when a film file is invalid', () => {
    writeJson(join(dirs.dataDir, 'films', 'broken-2000.json'), { ...makeFilm(), year: 'x' })
    const store = createDataStore(dirs)
    expect(() => store.filmBySlug('broken-2000')).toThrow(/broken-2000\.json/)
    expect(() => store.films()).toThrow(/broken-2000\.json/)
  })

  it('resolves membership in stored order and finds films by id', () => {
    const store = createDataStore(dirs)
    expect(
      store
        .membership()
        .movementsOf(1398)
        .map((m) => m.slug),
    ).toEqual(['b-wave', 'a-wave'])
    expect(
      store
        .membership()
        .movementsOf(5)
        .map((m) => m.slug),
    ).toEqual(['b-wave'])
    expect(
      store
        .membership()
        .collectionsOf(1398)
        .map((c) => c.slug),
    ).toEqual(['slow-cinema'])
    expect(store.membership().collectionsOf(5)).toEqual([])
    expect(store.filmById(1398)?.slug).toBe('stalker-1979')
    expect(store.filmById(7)).toBeUndefined()
  })

  it('throws naming the file when movements.json is invalid', () => {
    writeJson(join(dirs.dataDir, 'movements.json'), [{ slug: 'x' }])
    expect(() => createDataStore(dirs).movements()).toThrow(/Invalid data file .*movements\.json/)
  })

  it('throws naming the file when a file is not JSON', () => {
    writeFileSync(join(dirs.dataDir, 'people.json'), '{')
    expect(() => createDataStore(dirs).people()).toThrow(/people\.json/)
  })

  it('keeps a person slug only when the person has a page', () => {
    const store = createDataStore(dirs)
    expect(store.people().get(8452)?.slug).toBe('andrei-tarkovsky')
    expect(store.people().get(2)?.slug).toBeNull()
    expect(store.personBySlug('andrei-tarkovsky')?.tmdbId).toBe(8452)
    expect(store.personBySlug('two')).toBeUndefined()
    expect(store.personBySlug('../people')).toBeUndefined()
  })

  it('maps person pages by id', () => {
    const store = createDataStore(dirs)
    expect(store.personPages().get(8452)?.born).toBe('1932-04-04')
    expect(store.personPages().has(2)).toBe(false)
  })

  it('throws naming the file when person-pages.json is invalid', () => {
    writeJson(join(dirs.dataDir, 'person-pages.json'), [{ tmdbId: 1 }])
    expect(() => createDataStore(dirs).personPages()).toThrow(/person-pages\.json/)
  })

  it('applies a fact fix over only the given fields', () => {
    writeJson(join(dirs.contentDir, 'person-fact-fixes.json'), [
      { tmdbId: 8452, reason: 'test', deathPlace: { tr: 'Rolle', en: 'Rolle' } },
    ])
    expect(createDataStore(dirs).personPages().get(8452)).toEqual(
      makePersonPage({ deathPlace: { tr: 'Rolle', en: 'Rolle' } }),
    )
  })

  it('throws when a fact fix names a person without a page', () => {
    writeJson(join(dirs.contentDir, 'person-fact-fixes.json'), [
      { tmdbId: 2, reason: 'test', died: '2000' },
    ])
    expect(() => createDataStore(dirs).personPages()).toThrow(/person-fact-fixes\.json.*2/)
  })

  it('throws when a fact fix has no reason', () => {
    writeJson(join(dirs.contentDir, 'person-fact-fixes.json'), [{ tmdbId: 8452, reason: '' }])
    expect(() => createDataStore(dirs).personPages()).toThrow(/person-fact-fixes\.json/)
  })
})
