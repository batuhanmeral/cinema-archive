import type { MetadataRoute } from 'next'
import { pagePeople } from '@/features/person/queries'
import { store } from '@/lib/data'
import { LOCALES, type Locale } from '@/lib/i18n/locale'
import {
  archiveHref,
  collectionHref,
  collectionsHref,
  directorsHref,
  filmHref,
  homeHref,
  movementHref,
  movementsHref,
  personHref,
} from '@/lib/i18n/routes'

type PageHref = (locale: Locale) => string

// Dışa aktarılan her sayfa; dinamik yollar kendi generateStaticParams listeleriyle aynı kaynaktan.
function pages(): PageHref[] {
  const slugged = (href: (locale: Locale, slug: string) => string, slugs: string[]) =>
    slugs.map((slug) => (locale: Locale) => href(locale, slug))
  return [
    homeHref,
    movementsHref,
    collectionsHref,
    directorsHref,
    (locale) => archiveHref(locale, {}),
    ...slugged(
      movementHref,
      store.movements().map(({ slug }) => slug),
    ),
    ...slugged(
      collectionHref,
      store.collections().map(({ slug }) => slug),
    ),
    ...slugged(
      filmHref,
      store.films().map(({ slug }) => slug),
    ),
    ...slugged(
      personHref,
      pagePeople().flatMap(({ slug }) => (slug ? [slug] : [])),
    ),
  ]
}

// Her dilin adresi ayrı bir kayıttır ve öbür dildeki karşılığını hreflang ile gösterir.
export function buildSitemap(siteUrl: string): MetadataRoute.Sitemap {
  return pages().flatMap((href) => {
    const languages = { tr: `${siteUrl}${href('tr')}`, en: `${siteUrl}${href('en')}` }
    return LOCALES.map((locale) => ({ url: languages[locale], alternates: { languages } }))
  })
}

export function buildRobots(siteUrl: string): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${siteUrl}/sitemap.xml` }
}
