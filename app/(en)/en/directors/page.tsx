import type { Metadata } from 'next'
import { DirectorsPage } from '@/features/directors/DirectorsPage'
import { directorsDataUrl } from '@/features/directors/directors-data'
import { buildDirectorsMetadata } from '@/features/directors/metadata'
import { buildDirectorCards } from '@/features/directors/view-model'
import { store } from '@/lib/data'
import { getSiteEnv } from '@/lib/env'
import { PageTransition } from '@/components/PageTransition'
import { directorsHref } from '@/lib/i18n/routes'

export function generateMetadata(): Metadata {
  return buildDirectorsMetadata('en', getSiteEnv().siteUrl)
}

export default function Page() {
  const cards = buildDirectorCards(store.films(), store.people(), 'en')
  return (
    <PageTransition id={directorsHref('en')}>
      <DirectorsPage locale="en" cards={cards} dataUrl={directorsDataUrl('en.json')} />
    </PageTransition>
  )
}
