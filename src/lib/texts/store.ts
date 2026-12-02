import 'server-only'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { SLUG_PATTERN, localizedSchema, slugSchema } from '@/data/schemas'
import type { Locale } from '@/lib/i18n/locale'
import { parseBody, parseMovementText, type Block, type MovementText } from './parse'

export type TextFile = {
  path: string
  kind: 'movement' | 'person'
  slug: string
  locale: Locale
}

export type TextStore = {
  movementText(slug: string, locale: Locale): MovementText | null
  personBio(slug: string, locale: Locale): Block[] | null
  collectionDescription(slug: string, locale: Locale): string | null
  allTextFiles(): TextFile[]
}

const collectionTextsSchema = z.array(z.object({ slug: slugSchema }).and(localizedSchema))

const KIND_DIRS = [
  ['movement', 'movements'],
  ['person', 'people'],
] as const
const FILE_NAME = /^(.+)\.(tr|en)\.md$/

function readText<T>(path: string, parse: (source: string) => T): T | null {
  if (!existsSync(path)) return null
  try {
    return parse(readFileSync(path, 'utf8'))
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(`Invalid text file ${path}: ${reason}`, { cause: error })
  }
}

export function createTextStore(contentDir: string): TextStore {
  const textsDir = join(contentDir, 'texts')
  // Desen kontrolü, slug'ın dosya yolu olarak dizin dışına çıkmasını engeller.
  const textPath = (dir: string, slug: string, locale: Locale) =>
    SLUG_PATTERN.test(slug) ? join(textsDir, dir, `${slug}.${locale}.md`) : null
  const read = <T>(dir: string, slug: string, locale: Locale, parse: (source: string) => T) => {
    const path = textPath(dir, slug, locale)
    return path ? readText(path, parse) : null
  }

  let descriptions: Map<string, z.infer<typeof localizedSchema>> | undefined
  const collectionTexts = () => {
    if (descriptions) return descriptions
    const path = join(textsDir, 'collections.json')
    let json: unknown
    try {
      json = JSON.parse(readFileSync(path, 'utf8'))
    } catch (error) {
      throw new Error(`Cannot read data file ${path}`, { cause: error })
    }
    const parsed = collectionTextsSchema.safeParse(json)
    if (!parsed.success) {
      throw new Error(`Invalid data file ${path}:\n${z.prettifyError(parsed.error)}`)
    }
    return (descriptions = new Map(parsed.data.map((entry) => [entry.slug, entry])))
  }

  return {
    movementText: (slug, locale) => read('movements', slug, locale, parseMovementText),
    personBio: (slug, locale) =>
      read('people', slug, locale, (source) => parseBody(source, { headings: false })),
    collectionDescription: (slug, locale) => collectionTexts().get(slug)?.[locale] ?? null,
    allTextFiles() {
      return KIND_DIRS.flatMap(([kind, dirName]) => {
        const dir = join(textsDir, dirName)
        if (!existsSync(dir)) return []
        return readdirSync(dir)
          .filter((name) => name.endsWith('.md'))
          .sort()
          .map((name): TextFile => {
            const match = FILE_NAME.exec(name)
            if (!match) {
              throw new Error(`Text file ${join(dir, name)} must be named <slug>.<tr|en>.md`)
            }
            return {
              path: join(dir, name),
              kind,
              slug: match[1] as string,
              locale: match[2] as Locale,
            }
          })
      })
    },
  }
}

export const texts = createTextStore(join(process.cwd(), 'content'))
