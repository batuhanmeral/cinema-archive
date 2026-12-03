import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { awardGroupsFileSchema, themesFileSchema } from '../src/data/schemas'
import { readContent } from './content'
import { loadPipelineEnv } from './env'
import { createRefreshClients } from './refresh-clients'
import { runRefresh } from './run-refresh'
import { movementContentFileSchema } from './schemas'
import { fetchGenres, fetchMovie } from './sources/tmdb'
import { fetchAwardCounts, fetchPersonFacts } from './sources/wikidata'
import { readPreviousState, writeRefreshOutput } from './write-output'

const DATA_DIR = 'data'
const CONTENT_DIR = 'content'

function required<T>(value: T | null, name: string): T {
  if (value === null) throw new Error(`data/${name} is missing; run the list update first`)
  return value
}

// Aylık yenileme: yayındaki filmlerin TMDB ve Wikidata verisini tazeler, üyeliğe dokunmaz.
// Liste kaynaklarını (kült listesi, akım kaynakları, koleksiyon kuralları) hiç okumaz.
async function main(): Promise<void> {
  const env = loadPipelineEnv(process.env)
  const { tmdb, wikidata } = createRefreshClients(env)

  await readContent(CONTENT_DIR, 'themes.json', themesFileSchema)
  const awardGroups = await readContent(CONTENT_DIR, 'awards.json', awardGroupsFileSchema)
  const movementContents = await readContent(
    CONTENT_DIR,
    'movements.json',
    movementContentFileSchema,
  )
  const prev = await readPreviousState(DATA_DIR)
  const filmFiles = await readdir(join(DATA_DIR, 'films'))
  const publishedSlugs = new Set(
    filmFiles.filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)),
  )

  const output = await runRefresh({
    fetchMovie: (id) => fetchMovie(tmdb, id),
    awardCounts: (ids) => fetchAwardCounts(wikidata, ids, awardGroups),
    fetchGenres: () => fetchGenres(tmdb),
    personFacts: (ids) => fetchPersonFacts(wikidata, ids),
    movementContents,
    lock: required(prev.lock, 'lock.json'),
    publishedSlugs,
    people: required(prev.people, 'people.json'),
    personPages: required(prev.personPages, 'person-pages.json'),
    movements: required(prev.movements, 'movements.json'),
    collections: required(prev.collections, 'collections.json'),
    now: new Date().toISOString(),
  })
  await writeRefreshOutput(DATA_DIR, output)
  console.log(JSON.stringify(output.report.counts))
}

main().catch((error: unknown) => {
  // Yalnızca mesaj yazılır; stack ve başlıklar (token) çıktıya girmez.
  console.error(error instanceof Error ? error.message : 'Refresh failed')
  process.exitCode = 1
})
