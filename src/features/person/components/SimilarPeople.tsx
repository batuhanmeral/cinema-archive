import { FilmSection } from '@/components/FilmSection'
import { PortraitCard } from '@/components/PortraitCard'
import { Rail } from '@/components/rail/Rail'
import { SectionLink } from '@/features/home/components/SectionLink'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { directorsHref } from '@/lib/i18n/routes'
import type { SimilarPerson } from '../similar'

export function SimilarPeople({
  people,
  isDirector,
  locale,
}: {
  people: SimilarPerson[]
  isDirector: boolean
  locale: Locale
}) {
  if (people.length === 0) return null
  const title = messages[locale].person.similar[isDirector ? 'directors' : 'actors']
  const home = messages[locale].home

  return (
    <FilmSection
      title={title}
      action={
        isDirector ? (
          <SectionLink
            href={directorsHref(locale)}
            label={home.all.directors}
            shortLabel={home.allShort}
            sectionName={home.sections.directors}
          />
        ) : undefined
      }
    >
      {/* Oklar fotoğrafın ortasında: 168 px genişlik × 4/3. */}
      <div className="[--rail-image-h:224px]">
        <Rail label={title} locale={locale}>
          {people.map((person) => (
            <li key={person.href} className="w-30 md:w-42">
              <PortraitCard
                name={person.name}
                href={person.href}
                profilePath={person.profilePath}
                note={person.note}
                reason={person.reason}
              />
            </li>
          ))}
        </Rail>
      </div>
    </FilmSection>
  )
}
