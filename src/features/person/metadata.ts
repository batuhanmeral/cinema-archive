import type { Metadata } from 'next'
import type { Person } from '@/data/schemas'
import type { Locale } from '@/lib/i18n/locale'
import { personHref } from '@/lib/i18n/routes'
import { SITE_NAME } from '@/lib/site'

const OG_PROFILE_BASE = 'https://image.tmdb.org/t/p/w500'

// Açıklama, kahramandaki künye satırıdır (görev · yıllar · ülke · film sayısı).
export function buildPersonMetadata(
  person: Person,
  description: string,
  locale: Locale,
  siteUrl: string,
): Metadata {
  const { slug } = person
  if (!slug) throw new Error(`Person ${person.tmdbId} has no page`)
  return {
    title: `${person.name} · ${SITE_NAME}`,
    description,
    alternates: {
      canonical: `${siteUrl}${personHref(locale, slug)}`,
      languages: {
        tr: `${siteUrl}${personHref('tr', slug)}`,
        en: `${siteUrl}${personHref('en', slug)}`,
      },
    },
    ...(person.profilePath && {
      openGraph: { images: [`${OG_PROFILE_BASE}${person.profilePath}`] },
    }),
  }
}
