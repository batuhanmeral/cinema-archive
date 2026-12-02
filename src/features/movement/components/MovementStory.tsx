import { Fragment } from 'react'
import { SECTION_HEADING_CLASS } from '@/components/FilmSection'
import { IndexItem } from '@/components/IndexItem'
import { RichBlocks, RichInlines } from '@/components/RichText'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import type { MovementIndexRow, MovementStoryView } from '../view-model'

// Metin sütunu: alt başlıklar Big Shoulders 24 px, bağlantılar altı çizili, uzun satır 64ch ile sınırlı.
const TEXT_CLASS = [
  'min-w-0 max-w-[64ch]',
  '[&_h3]:mt-10 [&_h3]:mb-3 [&_h3]:font-display [&_h3]:text-2xl [&_h3]:font-bold [&_h3]:tracking-[.01em] [&_h3]:first:mt-0',
  '[&_p]:mb-4 [&_p]:text-[17px] [&_p]:leading-[1.75] [&_p]:wrap-break-word',
].join(' ')

function IndexValue({ row, locale }: { row: MovementIndexRow; locale: Locale }) {
  if (row.inlines) return <RichInlines inlines={row.inlines} locale={locale} />
  return row.items.map((item, i) => (
    <Fragment key={`${item.text}-${i}`}>
      {i > 0 && ', '}
      <IndexItem item={item} />
    </Fragment>
  ))
}

/**
 * "Akımın hikâyesi": solda giriş cümlesi ve tarih, sağda 340 px yapışkan künye
 * (onaylı taslak). 900 px altında künye metnin ardından gelir, yapışmaz.
 */
export function MovementStory({
  story,
  rows,
  locale,
}: {
  story: MovementStoryView
  rows: MovementIndexRow[]
  locale: Locale
}) {
  return (
    <section className="wrap pt-(--section-gap)">
      <h2 className={`mb-4 md:mb-5 ${SECTION_HEADING_CLASS}`}>
        {messages[locale].movement.sections.story}
      </h2>
      <div className="grid items-start gap-10 min-[900px]:grid-cols-[minmax(0,1fr)_340px] min-[900px]:gap-20">
        <div className={TEXT_CLASS}>
          <p className="text-xl! leading-[1.6]!">
            <RichInlines inlines={story.lead} locale={locale} />
          </p>
          <RichBlocks blocks={story.blocks} locale={locale} headingLevel="h3" />
        </div>
        <dl className="m-0 grid grid-cols-[96px_minmax(0,1fr)] gap-x-3.5 gap-y-2.5 border-t border-line pt-5 text-[13px] leading-[1.45] min-[900px]:sticky min-[900px]:top-24">
          {rows.map((row) => (
            <Fragment key={row.key}>
              <dt className="text-muted">{row.label}</dt>
              <dd className="m-0 wrap-break-word">
                <IndexValue row={row} locale={locale} />
              </dd>
            </Fragment>
          ))}
        </dl>
      </div>
    </section>
  )
}
