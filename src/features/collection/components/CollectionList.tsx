import { FilmList } from '@/components/FilmList'
import type { Locale } from '@/lib/i18n/locale'
import type { CollectionRow } from '../view-model'

export function CollectionList({ rows, locale }: { rows: CollectionRow[]; locale: Locale }) {
  return (
    <div className="wrap pt-(--section-gap)">
      <FilmList
        rows={rows.map(({ directors, ...row }) => ({ ...row, credit: directors }))}
        locale={locale}
        roleColumn="director"
      />
    </div>
  )
}
