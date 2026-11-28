import { User } from 'lucide-react'
import Image from 'next/image'
import { Fragment } from 'react'
import { SECTION_HEADING_CLASS } from '@/components/FilmSection'
import { IndexItem } from '@/components/IndexItem'
import { RichBlocks } from '@/components/RichText'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import type { PersonIndexRow, PersonView } from '../view-model'

// Portre 200 px; 2x ekranda w500 yeter.
const PORTRAIT_SIZES = '200px'

function Portrait({ path }: { path: string | null }) {
  if (!path) {
    return (
      <div className="grid aspect-3/4 w-50 shrink-0 place-items-center border border-line text-muted">
        <User size={40} strokeWidth={1.25} aria-hidden />
      </div>
    )
  }
  return (
    <div className="relative aspect-3/4 w-50 shrink-0">
      <Image src={path} alt="" fill sizes={PORTRAIT_SIZES} className="object-cover" />
    </div>
  )
}

function PersonIndex({ rows }: { rows: PersonIndexRow[] }) {
  return (
    <dl className="m-0 grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-3 border-t border-line pt-5 text-[15px] leading-[1.45]">
      {rows.map((row) => (
        <Fragment key={row.key}>
          <dt className="text-muted">{row.label}</dt>
          <dd className="m-0 wrap-break-word">
            {row.items.map((item, i) => (
              <Fragment key={`${item.text}-${i}`}>
                {i > 0 && ', '}
                <IndexItem item={item} />
              </Fragment>
            ))}
          </dd>
        </Fragment>
      ))}
    </dl>
  )
}

/**
 * Biyografi varsa solda portre + künye, ince çizginin sağında "Hakkında" (onaylı taslak).
 * Yoksa boş sütun bırakılmaz: portre ve künye yan yana, 768 px altında alt alta.
 */
export function PersonAbout({ view, locale }: { view: PersonView; locale: Locale }) {
  if (!view.bio) {
    return (
      <section className="wrap pt-(--section-gap)">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
          <Portrait path={view.portrait} />
          <div className="min-w-0 md:max-w-120 md:flex-1">
            <PersonIndex rows={view.index} />
          </div>
        </div>
      </section>
    )
  }
  return (
    <section className="wrap pt-(--section-gap)">
      <div className="grid gap-10 min-[900px]:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Portrait path={view.portrait} />
          <PersonIndex rows={view.index} />
        </div>
        <div className="min-w-0 min-[900px]:border-l min-[900px]:border-line min-[900px]:pl-10">
          <h2 className={`mb-4 md:mb-5 ${SECTION_HEADING_CLASS}`}>
            {messages[locale].person.about}
          </h2>
          <div className="[&_p]:mb-4 [&_p]:max-w-[64ch] [&_p]:text-[17px] [&_p]:leading-[1.75] [&_p]:wrap-break-word">
            <RichBlocks blocks={view.bio} locale={locale} />
          </div>
        </div>
      </div>
    </section>
  )
}
