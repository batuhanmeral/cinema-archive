import { TmdbCredit } from '@/components/TmdbCredit'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { DirectorGrid } from './components/DirectorGrid'
import { PAGE_SIZE, type DirectorGridCard } from './schemas'

export function DirectorsPage({
  locale,
  cards,
  dataUrl,
}: {
  locale: Locale
  cards: DirectorGridCard[]
  dataUrl: string
}) {
  const t = messages[locale].directors
  return (
    <main id="content" tabIndex={-1} className="outline-none">
      <h1 className="wrap pt-28 pb-2 font-display text-5xl leading-none font-extrabold md:text-7xl">
        {t.title}
      </h1>
      <p className="wrap pb-8 text-sm text-muted">{t.count(cards.length)}</p>
      <DirectorGrid
        initial={cards.slice(0, PAGE_SIZE)}
        total={cards.length}
        url={dataUrl}
        locale={locale}
      />
      <TmdbCredit locales={[locale]} />
    </main>
  )
}
