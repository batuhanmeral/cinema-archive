import type { Film, Person } from '@/data/schemas'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { personHref } from '@/lib/i18n/routes'
import type { DirectorGridCard } from './schemas'

/** Yönetmen başına yönettiği film sayısı; en çoktan aza, sonra ad (dile göre), sonra TMDB kimliği. */
export function buildDirectorCards(
  films: Film[],
  people: Map<number, Person>,
  locale: Locale,
): DirectorGridCard[] {
  const counts = new Map<number, number>()
  for (const film of films) {
    const ids = new Set(
      film.crew.filter((member) => member.job === 'director').map((member) => member.personId),
    )
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  const collator = new Intl.Collator(locale)
  return [...counts]
    .flatMap(([id, films]) => {
      const person = people.get(id)
      return person?.slug ? [{ id, films, person, slug: person.slug }] : []
    })
    .sort(
      (a, b) => b.films - a.films || collator.compare(a.person.name, b.person.name) || a.id - b.id,
    )
    .map(({ films, person, slug }) => ({
      name: person.name,
      href: personHref(locale, slug),
      profilePath: person.profilePath,
      note: messages[locale].movement.filmCount(films),
    }))
}
