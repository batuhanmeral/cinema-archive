import 'server-only'
import { notFound } from 'next/navigation'
import { TmdbCredit } from '@/components/TmdbCredit'
import { store } from '@/lib/data'
import type { Locale } from '@/lib/i18n/locale'
import { texts } from '@/lib/texts/store'
import { HallExit } from './components/HallExit'
import { MovementDirectors } from './components/MovementDirectors'
import { MovementFilms } from './components/MovementFilms'
import { MovementHero } from './components/MovementHero'
import { MovementIndex } from './components/MovementIndex'
import { MovementStory } from './components/MovementStory'
import { movementBySlug } from './queries'
import { buildMovementView } from './view-model'

export async function MovementPage({ slug, locale }: { slug: string; locale: Locale }) {
  const movement = movementBySlug(slug)
  if (!movement) notFound()

  const view = buildMovementView(movement, locale, {
    films: store.filmById,
    people: store.people(),
    movements: store.movements(),
    text: texts.movementText(slug, locale),
  })

  return (
    <main id="content" tabIndex={-1} className="outline-none">
      <MovementHero view={view} />
      {view.story ? (
        <MovementStory story={view.story} rows={view.index} locale={locale} />
      ) : (
        <MovementIndex rows={view.index} />
      )}
      <MovementDirectors directors={view.directors} locale={locale} />
      <MovementFilms films={view.films} locale={locale} />
      <HallExit previous={view.previous} next={view.next} locale={locale} />
      <TmdbCredit locales={[locale]} />
    </main>
  )
}
