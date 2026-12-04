import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MovementPage } from '@/features/movement/MovementPage'
import { buildMovementMetadata } from '@/features/movement/metadata'
import { movementBySlug } from '@/features/movement/queries'
import { store } from '@/lib/data'
import { getSiteEnv } from '@/lib/env'
import { PageTransition } from '@/components/PageTransition'
import { movementHref } from '@/lib/i18n/routes'

type Props = { params: Promise<{ slug: string }> }

// Statik dışa aktarımda yalnızca bilinen akımlar üretilir; diğer slug'lar 404.
export const dynamicParams = false

export function generateStaticParams() {
  return store.movements().map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const movement = movementBySlug((await params).slug)
  if (!movement) notFound()
  return buildMovementMetadata(movement, 'tr', getSiteEnv().siteUrl)
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  return (
    <PageTransition id={movementHref('tr', slug)}>
      <MovementPage slug={slug} locale="tr" />
    </PageTransition>
  )
}
