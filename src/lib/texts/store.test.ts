import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTextStore } from './store'

let root: string

const header = 'lead: L\nsignature: S\ninfluencedBy: B\ninfluenced: I\n---\n'

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'text-store-'))
  mkdirSync(join(root, 'texts', 'movements'), { recursive: true })
  mkdirSync(join(root, 'texts', 'people'), { recursive: true })
  writeFileSync(join(root, 'texts', 'collections.json'), '[{"slug":"a","tr":"Bir","en":"One"}]')
  writeFileSync(join(root, 'texts', 'movements', '.gitkeep'), '')
  writeFileSync(join(root, 'texts', 'movements', 'wave.tr.md'), `${header}Metin.`)
  writeFileSync(join(root, 'texts', 'people', 'jane.en.md'), 'Bio.')
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('createTextStore', () => {
  it('reads movement texts, bios and collection descriptions by locale', () => {
    const texts = createTextStore(root)
    expect(texts.movementText('wave', 'tr')?.body).toHaveLength(1)
    expect(texts.movementText('wave', 'en')).toBeNull()
    expect(texts.personBio('jane', 'en')).toEqual([
      { kind: 'paragraph', inlines: [{ kind: 'text', text: 'Bio.' }] },
    ])
    expect(texts.personBio('jane', 'tr')).toBeNull()
    expect(texts.collectionDescription('a', 'en')).toBe('One')
    expect(texts.collectionDescription('missing', 'en')).toBeNull()
  })

  it('lists only markdown files with slug, kind and locale', () => {
    expect(createTextStore(root).allTextFiles()).toEqual([
      {
        path: join(root, 'texts', 'movements', 'wave.tr.md'),
        kind: 'movement',
        slug: 'wave',
        locale: 'tr',
      },
      {
        path: join(root, 'texts', 'people', 'jane.en.md'),
        kind: 'person',
        slug: 'jane',
        locale: 'en',
      },
    ])
  })

  it('names the file when a text has a syntax error', () => {
    writeFileSync(join(root, 'texts', 'people', 'jane.en.md'), 'a **b**')
    expect(() => createTextStore(root).personBio('jane', 'en')).toThrow(/jane\.en\.md: line 1/)
  })

  it('rejects a markdown file without a locale suffix', () => {
    writeFileSync(join(root, 'texts', 'people', 'jane.md'), 'x')
    expect(() => createTextStore(root).allTextFiles()).toThrow(/jane\.md/)
  })

  it('names the file when collections.json is invalid', () => {
    writeFileSync(join(root, 'texts', 'collections.json'), '[{"slug":"a"}]')
    expect(() => createTextStore(root).collectionDescription('a', 'en')).toThrow(
      /collections\.json/,
    )
  })

  it('treats a missing text directory as empty', () => {
    rmSync(join(root, 'texts', 'people'), { recursive: true })
    expect(createTextStore(root).allTextFiles()).toHaveLength(1)
  })
})
