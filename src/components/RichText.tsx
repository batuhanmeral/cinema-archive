import Link from 'next/link'
import type { Locale } from '@/lib/i18n/locale'
import { collectionHref, filmHref, movementHref, personHref } from '@/lib/i18n/routes'
import type { Block, Inline, LinkType } from '@/lib/texts/parse'

const HREFS: Record<LinkType, (locale: Locale, slug: string) => string> = {
  film: filmHref,
  person: personHref,
  movement: movementHref,
  collection: collectionHref,
}

const LINK_CLASS = 'border-b border-muted transition-colors hover:border-accent hover:text-accent'

export function RichInlines({ inlines, locale }: { inlines: Inline[]; locale: Locale }) {
  return inlines.map((inline, index) =>
    inline.kind === 'text' ? (
      inline.text
    ) : (
      <Link
        key={index}
        href={HREFS[inline.target.type](locale, inline.target.slug)}
        className={LINK_CLASS}
      >
        {inline.text}
      </Link>
    ),
  )
}

// Başlık düzeyi sayfaya göre seçilir: bölüm başlığı h2 olan sayfada alt başlıklar h3 olur.
export function RichBlocks({
  blocks,
  locale,
  headingLevel: Heading = 'h2',
}: {
  blocks: Block[]
  locale: Locale
  headingLevel?: 'h2' | 'h3'
}) {
  return blocks.map((block, index) =>
    block.kind === 'heading' ? (
      <Heading key={index}>
        <RichInlines inlines={block.inlines} locale={locale} />
      </Heading>
    ) : (
      <p key={index}>
        <RichInlines inlines={block.inlines} locale={locale} />
      </p>
    ),
  )
}
