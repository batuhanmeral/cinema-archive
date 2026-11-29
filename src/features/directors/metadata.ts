import type { Metadata } from 'next'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { directorsHref } from '@/lib/i18n/routes'
import { SITE_NAME } from '@/lib/site'

export function buildDirectorsMetadata(locale: Locale, siteUrl: string): Metadata {
  const t = messages[locale].directors
  return {
    title: `${t.title} · ${SITE_NAME}`,
    description: t.description,
    alternates: {
      canonical: `${siteUrl}${directorsHref(locale)}`,
      languages: {
        tr: `${siteUrl}${directorsHref('tr')}`,
        en: `${siteUrl}${directorsHref('en')}`,
      },
    },
  }
}
