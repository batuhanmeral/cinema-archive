import type { MetadataRoute } from 'next'
import { buildRobots } from '@/features/seo/sitemap'
import { getSiteEnv } from '@/lib/env'

// Statik dışa aktarım (output: export) bu yolun build sırasında üretilmesini ister.
export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return buildRobots(getSiteEnv().siteUrl)
}
