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
  return buildDirectorsMetadata('tr', getSiteEnv().siteUrl)
}

export default function Page() {
  const cards = buildDirectorCards(store.films(), store.people(), 'tr')
  return (
    <PageTransition id={directorsHref('tr')}>
      <DirectorsPage locale="tr" cards={cards} dataUrl={directorsDataUrl('tr.json')} />
    </PageTransition>
  )
}
