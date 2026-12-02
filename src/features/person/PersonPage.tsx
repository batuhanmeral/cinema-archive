import 'server-only'
import { notFound } from 'next/navigation'
import { TmdbCredit } from '@/components/TmdbCredit'
import type { Locale } from '@/lib/i18n/locale'
import { PersonAbout } from './components/PersonAbout'
import { PersonFilms } from './components/PersonFilms'
import { PersonHero } from './components/PersonHero'
import { SimilarPeople } from './components/SimilarPeople'
import { personBySlug, personSimilar, personView } from './queries'

export async function PersonPage({ slug, locale }: { slug: string; locale: Locale }) {
  const person = personBySlug(slug)
  if (!person) notFound()

  const view = personView(person, locale)

  return (
    <main id="content" tabIndex={-1} className="outline-none">
      <PersonHero view={view} />
      <PersonAbout view={view} locale={locale} />
      <PersonFilms rows={view.films} locale={locale} />
      <SimilarPeople
        people={personSimilar(person, locale)}
        isDirector={view.isDirector}
        locale={locale}
      />
      <TmdbCredit locales={[locale]} />
    </main>
  )
}
