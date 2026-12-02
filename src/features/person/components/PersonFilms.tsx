import { FilmList, type FilmListRow } from '@/components/FilmList'
import { FilmSection } from '@/components/FilmSection'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'

export function PersonFilms({ rows, locale }: { rows: FilmListRow[]; locale: Locale }) {
  if (rows.length === 0) return null
  return (
    <FilmSection title={messages[locale].person.films}>
      <FilmList rows={rows} locale={locale} roleColumn="role" />
    </FilmSection>
  )
}
