import type { Metadata } from 'next'
import { ArchivePage } from '@/features/archive/ArchivePage'
import { buildArchiveMetadata } from '@/features/archive/metadata'
import { getSiteEnv } from '@/lib/env'
import { PageTransition } from '@/components/PageTransition'
import { archiveHref } from '@/lib/i18n/routes'

export function generateMetadata(): Metadata {
  return buildArchiveMetadata('tr', getSiteEnv().siteUrl)
}

export default function Page() {
  return (
    <PageTransition id={archiveHref('tr', {})}>
      <ArchivePage locale="tr" />
    </PageTransition>
  )
}
