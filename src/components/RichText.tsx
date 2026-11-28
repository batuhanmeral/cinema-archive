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

export function RichBlocks({ blocks, locale }: { blocks: Block[]; locale: Locale }) {
  return blocks.map((block, index) =>
    block.kind === 'heading' ? (
      <h2 key={index}>
        <RichInlines inlines={block.inlines} locale={locale} />
      </h2>
    ) : (
      <p key={index}>
        <RichInlines inlines={block.inlines} locale={locale} />
      </p>
    ),
  )
}
