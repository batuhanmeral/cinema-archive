import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createDataStore } from '@/lib/data'
import type { Block, Inline } from './parse'
import { createTextStore } from './store'

const contentDir = join(process.cwd(), 'content')
const data = createDataStore({ dataDir: join(process.cwd(), 'data'), contentDir })
const texts = createTextStore(contentDir)
const files = texts.allTextFiles()
const MAX_DESCRIPTION = 220

type Link = { text: string; type: string; slug: string }

function linksIn(inlines: Inline[]): Link[] {
  return inlines.flatMap((i) => (i.kind === 'link' ? [{ text: i.text, ...i.target }] : []))
}
const linksInBlocks = (blocks: Block[]) => blocks.flatMap((b) => linksIn(b.inlines))

function linksOfFile(file: (typeof files)[number]): Link[] {
  if (file.kind === 'person') return linksInBlocks(texts.personBio(file.slug, file.locale) ?? [])
  const text = texts.movementText(file.slug, file.locale)
  if (!text) return []
  return [
    ...linksIn(text.lead),
    ...linksIn(text.signature),
    ...linksIn(text.influencedBy ?? []),
    ...linksIn(text.influenced ?? []),
    ...linksInBlocks(text.body),
  ]
}

function targetExists({ type, slug }: Link): boolean {
  if (type === 'film') return data.filmBySlug(slug) !== undefined
  if (type === 'person') return data.personBySlug(slug) !== undefined
  if (type === 'movement') return data.movements().some((m) => m.slug === slug)
  return data.collections().some((c) => c.slug === slug)
}

describe('written content', () => {
  it('names an existing movement or page person in every file', () => {
    const movements = new Set(data.movements().map((m) => m.slug))
    for (const file of files) {
      const known =
        file.kind === 'movement' ? movements.has(file.slug) : !!data.personBySlug(file.slug)
      expect(known, `${file.path}: no ${file.kind} page for slug "${file.slug}"`).toBe(true)
    }
  })

  it('has both locales for every file', () => {
    const present = new Set(files.map((f) => `${f.kind}/${f.slug}/${f.locale}`))
    for (const file of files) {
      const twin = file.locale === 'tr' ? 'en' : 'tr'
      expect(
        present.has(`${file.kind}/${file.slug}/${twin}`),
        `${file.path}: missing the ${twin} text for "${file.slug}"`,
      ).toBe(true)
    }
  })

  it('parses every file and links only to existing targets', () => {
    for (const file of files) {
      for (const link of linksOfFile(file)) {
        expect(
          targetExists(link),
          `${file.path}: ${link.type} link "${link.slug}" does not exist (person links need a page)`,
        ).toBe(true)
      }
    }
  })

  it('keeps collection descriptions short and for known collections', () => {
    const path = join(contentDir, 'texts', 'collections.json')
    const entries = JSON.parse(readFileSync(path, 'utf8')) as {
      slug: string
      tr: string
      en: string
    }[]
    const known = new Set(data.collections().map((c) => c.slug))
    for (const entry of entries) {
      expect(known.has(entry.slug), `${path}: unknown collection "${entry.slug}"`).toBe(true)
      for (const locale of ['tr', 'en'] as const) {
        expect(
          entry[locale].length,
          `${path}: "${entry.slug}" ${locale} is over ${MAX_DESCRIPTION} characters`,
        ).toBeLessThanOrEqual(MAX_DESCRIPTION)
      }
    }
  })
})
