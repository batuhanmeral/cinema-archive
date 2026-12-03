import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import {
  type Collection,
  collectionsFileSchema,
  filmSchema,
  genresFileSchema,
  type Movement,
  movementsFileSchema,
  peopleFileSchema,
  type Person,
  type PersonPage,
  personPagesFileSchema,
} from '../src/data/schemas'
import {
  importReportSchema,
  keywordStatSchema,
  type LockFile,
  lockFileSchema,
  refreshReportSchema,
} from './schemas'
import { parseOrThrow } from './lib/validate'
import type { ImportOutput } from './run-import'
import type { RefreshOutput } from './run-refresh'

const keywordsFileSchema = z.array(keywordStatSchema)

type Part = { path: string; data: unknown }

// Liste güncellemesi ve yenilemenin ortak yazdığı site verisi; önce hepsi doğrulanır.
type SiteData = Omit<RefreshOutput, 'report'>

function siteParts(output: SiteData): Part[] {
  const slugs = new Set<string>()
  const filmParts = output.films.map((film) => {
    const path = `films/${film.slug}.json`
    parseOrThrow(filmSchema, path, film)
    if (slugs.has(film.slug)) throw new Error(`Duplicate film slug in ${path}`)
    slugs.add(film.slug)
    return { path, data: film }
  })
  const parts: Part[] = [
    ...filmParts,
    { path: 'people.json', data: output.people },
    { path: 'person-pages.json', data: output.personPages },
    { path: 'genres.json', data: output.genres },
    { path: 'movements.json', data: output.movements },
    { path: 'collections.json', data: output.collections },
    { path: 'reports/keywords.json', data: output.keywords },
  ]
  parseOrThrow(peopleFileSchema, 'people.json', output.people)
  parseOrThrow(personPagesFileSchema, 'person-pages.json', output.personPages)
  parseOrThrow(genresFileSchema, 'genres.json', output.genres)
  parseOrThrow(movementsFileSchema, 'movements.json', output.movements)
  parseOrThrow(collectionsFileSchema, 'collections.json', output.collections)
  parseOrThrow(keywordsFileSchema, 'reports/keywords.json', output.keywords)
  return parts
}

function buildParts(output: ImportOutput): Part[] {
  const parts = siteParts(output)
  parseOrThrow(lockFileSchema, 'lock.json', output.lock)
  parseOrThrow(importReportSchema, 'reports/import-report.json', output.report)
  return [
    ...parts,
    { path: 'lock.json', data: output.lock },
    { path: 'reports/import-report.json', data: output.report },
  ]
}

const writeJson = (dataDir: string, { path, data }: Part) =>
  writeFile(join(dataDir, path), `${JSON.stringify(data, null, 2)}\n`)

async function listFilmFiles(dataDir: string): Promise<string[]> {
  try {
    return (await readdir(join(dataDir, 'films'))).filter((name) => name.endsWith('.json'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

// Sonradan adult işaretlenen kilitli filmin eski dosyası silinmeli; site films/ klasöründeki
// her dosyayı yayınlar. Başka bir dosya silinecekse bu bir hatadır, hiçbir şey yazılmaz.
async function findStaleFilms(dataDir: string, output: ImportOutput): Promise<string[]> {
  const current = new Set(output.films.map((film) => `${film.slug}.json`))
  const adultIds = new Set(output.report.adultExcluded.map((entry) => entry.tmdbId))
  const removable = new Set(
    output.lock.films.filter((entry) => adultIds.has(entry.tmdbId)).map((e) => `${e.slug}.json`),
  )
  const stale = (await listFilmFiles(dataDir)).filter((name) => !current.has(name))
  const unexpected = stale.filter((name) => !removable.has(name))
  if (unexpected.length > 0) {
    throw new Error(`Refusing to remove film files not excluded as adult: ${unexpected.join(', ')}`)
  }
  return stale
}

// Önce her parça doğrulanır; tek hata bile diske hiçbir şey yazılmamasını sağlar.
export async function writeImportOutput(dataDir: string, output: ImportOutput): Promise<void> {
  const parts = buildParts(output)
  const stale = await findStaleFilms(dataDir, output)
  await mkdir(join(dataDir, 'films'), { recursive: true })
  await mkdir(join(dataDir, 'reports'), { recursive: true })
  for (const part of parts.filter((p) => p.path !== 'lock.json')) await writeJson(dataDir, part)
  for (const name of stale) await rm(join(dataDir, 'films', name))
  // lock.json en sonda yazılır; yarım kalan yazım eski kilidi bozmaz.
  for (const part of parts.filter((p) => p.path === 'lock.json')) await writeJson(dataDir, part)
}

// Yenileme yayındaki film kümesini değiştiremez: kilit ve import raporu hiç yazılmaz, film
// dosyalarının adları aynı kalmalıdır. Önce her parça doğrulanır; hata varsa hiçbir şey yazılmaz.
export async function writeRefreshOutput(dataDir: string, output: RefreshOutput): Promise<void> {
  const parts = siteParts(output)
  parseOrThrow(refreshReportSchema, 'reports/refresh-report.json', output.report)
  const current = new Set(await listFilmFiles(dataDir))
  const next = new Set(output.films.map((film) => `${film.slug}.json`))
  const changed = [
    ...[...next].filter((name) => !current.has(name)),
    ...[...current].filter((name) => !next.has(name)),
  ].sort()
  if (changed.length > 0) {
    throw new Error(`Refresh would add or remove film files: ${changed.join(', ')}`)
  }
  await mkdir(join(dataDir, 'reports'), { recursive: true })
  for (const part of parts) await writeJson(dataDir, part)
  await writeJson(dataDir, { path: 'reports/refresh-report.json', data: output.report })
}

async function readJsonIfExists(dataDir: string, name: string, schema: z.ZodType) {
  let text: string
  try {
    text = await readFile(join(dataDir, name), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(`Invalid JSON in ${name}`)
  }
  parseOrThrow(schema, name, data)
  return data
}

type PreviousState = {
  lock: LockFile | null
  people: Person[] | null
  personPages: PersonPage[] | null
  movements: Movement[] | null
  collections: Collection[] | null
}

export async function readPreviousState(dataDir: string): Promise<PreviousState> {
  return {
    lock: (await readJsonIfExists(dataDir, 'lock.json', lockFileSchema)) as LockFile | null,
    people: (await readJsonIfExists(dataDir, 'people.json', peopleFileSchema)) as Person[] | null,
    personPages: (await readJsonIfExists(dataDir, 'person-pages.json', personPagesFileSchema)) as
      PersonPage[] | null,
    movements: (await readJsonIfExists(dataDir, 'movements.json', movementsFileSchema)) as
      Movement[] | null,
    collections: (await readJsonIfExists(dataDir, 'collections.json', collectionsFileSchema)) as
      Collection[] | null,
  }
}
