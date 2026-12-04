import { CONCURRENCY, userAgent } from './config'
import type { PipelineEnv } from './env'
import { createHttpClient, type HttpClient } from './lib/http'

// Aylık yenileme HTTP önbelleğini hiç kullanmaz: TMDB verisi en geç 6 ayda bir tazelenmeli,
// .cache/http ise hiç eskimez. --fresh gibi bir seçenek yoktur, önbellekli kip de yoktur.
export function createRefreshClients(
  env: PipelineEnv,
  create: typeof createHttpClient = createHttpClient,
): { tmdb: HttpClient; wikidata: HttpClient } {
  const common = { userAgent: userAgent(env.siteUrl), cacheDir: null }
  return {
    // Token yalnızca TMDB istemcisine verilir.
    tmdb: create({
      ...common,
      concurrency: CONCURRENCY.tmdb,
      headers: { Authorization: `Bearer ${env.tmdbAccessToken}` },
    }),
    wikidata: create({ ...common, concurrency: CONCURRENCY.wikidata }),
  }
}
