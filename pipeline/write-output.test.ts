import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { makeFilm, makePerson, makePersonPage } from '../src/data/fixtures'
import type { ImportOutput } from './run-import'
import type { RefreshOutput } from './run-refresh'
import { readPreviousState, writeImportOutput, writeRefreshOutput } from './write-output'

function validOutput(overrides: Partial<ImportOutput> = {}): ImportOutput {
  return {
    films: [makeFilm()],
    people: [makePerson()],
    personPages: [makePersonPage()],
    genres: [{ id: 878, tr: 'Bilim Kurgu', en: 'Science Fiction' }],
    lock: {
      version: 1,
      films: [
        { tmdbId: 1398, slug: 'stalker-1979', sources: ['cult-list'], addedAt: '2026-10-30' },
      ],
    },
    report: {
      generatedAt: '2026-10-30T10:00:00.000Z',
      counts: {
        listRows: 1,
        films: 1,
        added: 1,
        missingFromSources: 0,
        review: 0,
        adultExcluded: 0,
        skipped: 0,
      },
      added: [{ tmdbId: 1398, slug: 'stalker-1979' }],
      missingFromSources: [],
      review: [],
      adultExcluded: [],
      skipped: [],
      groups: { movements: [], collections: [] },
    },
    keywords: [{ id: 1, name: 'zone', films: 1 }],
    movements: [
      {
        slug: 'soviet-cinema',
        name: { tr: 'Sovyet Sineması', en: 'Soviet Cinema' },
        years: { start: 1975, end: null },
        countries: ['SU'],
        pioneerIds: [8452],
        filmIds: [1398],
      },
    ],
    collections: [{ slug: 'zone', name: { tr: 'Bölge', en: 'Zone' }, filmIds: [1398] }],
    ...overrides,
  }
}

const tempDir = () => mkdtemp(join(tmpdir(), 'data-'))

describe('writeImportOutput', () => {
  it('writes nothing when one film is invalid', async () => {
    const dir = await tempDir()
    const output = validOutput({ films: [makeFilm(), makeFilm({ slug: 'Bad Slug' })] })
    await expect(writeImportOutput(dir, output)).rejects.toThrow(/films\/Bad Slug\.json|Bad Slug/)
    expect(await readdir(dir)).toEqual([])
  })

  it('refuses two films with the same slug and writes nothing', async () => {
    const dir = await tempDir()
    const output = validOutput({ films: [makeFilm(), makeFilm({ tmdbId: 2 })] })
    await expect(writeImportOutput(dir, output)).rejects.toThrow(/stalker-1979/)
    expect(await readdir(dir)).toEqual([])
  })

  it('writes 2-space JSON with a trailing newline', async () => {
    const dir = await tempDir()
    await writeImportOutput(dir, validOutput())
    const text = await readFile(join(dir, 'lock.json'), 'utf8')
    expect(text).toBe(`${JSON.stringify(validOutput().lock, null, 2)}\n`)
    expect(await readdir(join(dir, 'films'))).toEqual(['stalker-1979.json'])
    expect(await readdir(join(dir, 'reports'))).toEqual(['import-report.json', 'keywords.json'])
  })

  it('removes the film file of a locked film the next run excludes as adult', async () => {
    const dir = await tempDir()
    const alien = makeFilm({ tmdbId: 348, slug: 'alien-1979' })
    const lock = {
      version: 1 as const,
      films: [
        { tmdbId: 348, slug: 'alien-1979', sources: ['cult-list'], addedAt: '2026-10-30' },
        { tmdbId: 1398, slug: 'stalker-1979', sources: ['cult-list'], addedAt: '2026-10-30' },
      ],
    }
    await writeImportOutput(dir, validOutput({ films: [alien, makeFilm()], lock }))
    await writeFile(join(dir, 'films', 'notes.txt'), 'kept')

    // İkinci koşu: TMDB Stalker'ı adult işaretledi; kilit girdisi kalır, film yayından çıkar.
    const report = validOutput().report
    const adultExcluded = [{ wikiTitle: 'Stalker (film)', tmdbId: 1398, title: 'Stalker' }]
    await writeImportOutput(
      dir,
      validOutput({ films: [alien], lock, report: { ...report, adultExcluded } }),
    )

    expect((await readdir(join(dir, 'films'))).sort()).toEqual(['alien-1979.json', 'notes.txt'])
    expect(JSON.parse(await readFile(join(dir, 'lock.json'), 'utf8'))).toEqual(lock)
    expect(await readdir(join(dir, 'reports'))).toEqual(['import-report.json', 'keywords.json'])
  })

  it('refuses to remove film files that are not excluded as adult and writes nothing', async () => {
    const dir = await tempDir()
    await writeImportOutput(dir, validOutput())
    const peopleBefore = await readFile(join(dir, 'people.json'), 'utf8')

    // Boş film listesi (ör. ileride bir hata) yayındaki her film dosyasını silmemeli.
    const output = validOutput({ films: [], people: [] })
    await expect(writeImportOutput(dir, output)).rejects.toThrow(/stalker-1979\.json/)

    expect(await readdir(join(dir, 'films'))).toEqual(['stalker-1979.json'])
    expect(await readFile(join(dir, 'people.json'), 'utf8')).toBe(peopleBefore)
  })

  it('writes person-pages.json', async () => {
    const dir = await tempDir()
    await writeImportOutput(dir, validOutput())
    expect(JSON.parse(await readFile(join(dir, 'person-pages.json'), 'utf8'))).toEqual([
      makePersonPage(),
    ])
  })

  it('writes nothing when person pages repeat an id', async () => {
    const dir = await tempDir()
    const output = validOutput({ personPages: [makePersonPage(), makePersonPage()] })
    await expect(writeImportOutput(dir, output)).rejects.toThrow(/person-pages\.json/)
    expect(await readdir(dir)).toEqual([])
  })

  it('writes nothing when a movement has no films', async () => {
    const dir = await tempDir()
    const [soviet] = validOutput().movements
    const output = validOutput({ movements: [{ ...soviet!, filmIds: [] }] })
    await expect(writeImportOutput(dir, output)).rejects.toThrow(/movements\.json/)
    expect(await readdir(dir)).toEqual([])
  })

  it('round-trips through readPreviousState', async () => {
    const dir = await tempDir()
    const output = validOutput()
    await writeImportOutput(dir, output)
    expect((await readdir(dir)).sort()).toEqual([
      'collections.json',
      'films',
      'genres.json',
      'lock.json',
      'movements.json',
      'people.json',
      'person-pages.json',
      'reports',
    ])
    expect(await readPreviousState(dir)).toEqual({
      lock: output.lock,
      people: output.people,
      personPages: output.personPages,
      movements: output.movements,
      collections: output.collections,
    })
  })

  it('returns nulls when no previous state exists', async () => {
    expect(await readPreviousState(await tempDir())).toEqual({
      lock: null,
      people: null,
      personPages: null,
      movements: null,
      collections: null,
    })
  })

  it('names the file when a stored JSON file is malformed', async () => {
    const dir = await tempDir()
    await writeFile(join(dir, 'lock.json'), '{ nope')
    await expect(readPreviousState(dir)).rejects.toThrow(/lock\.json/)
  })
})

function refreshOutput(overrides: Partial<RefreshOutput> = {}): RefreshOutput {
  const { films, people, personPages, genres, keywords, movements, collections } = validOutput()
  return {
    films: films.map((film) => ({ ...film, voteCount: film.voteCount + 10 })),
    people,
    personPages,
    genres,
    keywords,
    movements,
    collections,
    report: {
      generatedAt: '2026-12-01T03:00:00.000Z',
      counts: { films: 1, personPages: 1 },
      personPagesAdded: [],
      personPagesRemoved: [],
      groupOrderChanged: [],
    },
    ...overrides,
  }
}

async function seededDir() {
  const dir = await tempDir()
  await writeImportOutput(dir, validOutput())
  const read = (name: string) => readFile(join(dir, name), 'utf8')
  return { dir, read }
}

describe('writeRefreshOutput', () => {
  it('rewrites the site data but leaves the lock and the import report byte for byte', async () => {
    const { dir, read } = await seededDir()
    const lockBefore = await read('lock.json')
    const importReportBefore = await read('reports/import-report.json')
    await writeRefreshOutput(dir, refreshOutput())
    expect(await read('lock.json')).toBe(lockBefore)
    expect(await read('reports/import-report.json')).toBe(importReportBefore)
    expect(JSON.parse(await read('films/stalker-1979.json')).voteCount).toBe(1510)
    expect(JSON.parse(await read('reports/refresh-report.json'))).toEqual(refreshOutput().report)
    expect((await readdir(join(dir, 'reports'))).sort()).toEqual([
      'import-report.json',
      'keywords.json',
      'refresh-report.json',
    ])
  })

  it('refuses to add a film file and changes nothing', async () => {
    const { dir, read } = await seededDir()
    const before = await read('films/stalker-1979.json')
    const extra = makeFilm({ tmdbId: 2, slug: 'extra-2000' })
    await expect(
      writeRefreshOutput(dir, refreshOutput({ films: [...refreshOutput().films, extra] })),
    ).rejects.toThrow('Refresh would add or remove film files: extra-2000.json')
    expect(await read('films/stalker-1979.json')).toBe(before)
    expect(await readdir(join(dir, 'films'))).toEqual(['stalker-1979.json'])
  })

  it('refuses to remove a film file and changes nothing', async () => {
    const { dir, read } = await seededDir()
    const peopleBefore = await read('people.json')
    await expect(writeRefreshOutput(dir, refreshOutput({ films: [] }))).rejects.toThrow(
      'Refresh would add or remove film files: stalker-1979.json',
    )
    expect(await read('people.json')).toBe(peopleBefore)
  })

  it('fails validation on a repeated person page before writing anything', async () => {
    const { dir, read } = await seededDir()
    const before = await read('films/stalker-1979.json')
    const output = refreshOutput({ personPages: [makePersonPage(), makePersonPage()] })
    await expect(writeRefreshOutput(dir, output)).rejects.toThrow(/person-pages\.json/)
    expect(await read('films/stalker-1979.json')).toBe(before)
    await expect(read('reports/refresh-report.json')).rejects.toThrow()
  })

  it('fails validation on a malformed report before writing anything', async () => {
    const { dir, read } = await seededDir()
    const before = await read('films/stalker-1979.json')
    const report = { ...refreshOutput().report, groupOrderChanged: ['Not A Slug'] }
    await expect(writeRefreshOutput(dir, refreshOutput({ report }))).rejects.toThrow(
      /refresh-report\.json/,
    )
    expect(await read('films/stalker-1979.json')).toBe(before)
  })
})

describe('readPreviousState person pages', () => {
  it('reads person-pages.json', async () => {
    const { dir } = await seededDir()
    expect((await readPreviousState(dir)).personPages).toEqual([makePersonPage()])
  })
})
