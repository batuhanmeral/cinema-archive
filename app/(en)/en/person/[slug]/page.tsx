import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PersonPage } from '@/features/person/PersonPage'
import { buildPersonMetadata } from '@/features/person/metadata'
import { pagePeople, personBySlug, personView } from '@/features/person/queries'
import { getSiteEnv } from '@/lib/env'
import { PageTransition } from '@/components/PageTransition'
import { personHref } from '@/lib/i18n/routes'

type Props = { params: Promise<{ slug: string }> }

// Statik dışa aktarımda yalnızca sayfası olan kişiler üretilir; diğer slug'lar 404.
export const dynamicParams = false

export function generateStaticParams() {
  return pagePeople().flatMap(({ slug }) => (slug ? [{ slug }] : []))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const person = personBySlug((await params).slug)
  if (!person) notFound()
  return buildPersonMetadata(person, personView(person, 'en').meta, 'en', getSiteEnv().siteUrl)
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  return (
    <PageTransition id={personHref('en', slug)}>
      <PersonPage slug={slug} locale="en" />
    </PageTransition>
  )
}
