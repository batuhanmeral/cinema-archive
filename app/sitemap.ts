import type { MetadataRoute } from 'next'
import { buildSitemap } from '@/features/seo/sitemap'
import { getSiteEnv } from '@/lib/env'

// Statik dışa aktarım (output: export) bu yolun build sırasında üretilmesini ister.
export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(getSiteEnv().siteUrl)
}
