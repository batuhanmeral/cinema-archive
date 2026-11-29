import { describe, expect, it } from 'vitest'
import { TextSyntaxError, parseBody, parseInlines, parseMovementText } from './parse'

const text = (value: string) => ({ kind: 'text', text: value })
const link = (value: string, type: string, slug: string) => ({
  kind: 'link',
  text: value,
  target: { type, slug },
})

function lineOf(run: () => unknown): number {
  try {
    run()
  } catch (error) {
    if (error instanceof TextSyntaxError) return error.line
    throw error
  }
  throw new Error('did not throw')
}

describe('parseInlines', () => {
  it('returns plain text as one node', () => {
    expect(parseInlines('Yeni Dalga, 1959.')).toEqual([text('Yeni Dalga, 1959.')])
  })

  it('parses links with text on both sides', () => {
    expect(parseInlines("[Serseri Aşıklar](film:breathless-1960)'ı izle")).toEqual([
      link('Serseri Aşıklar', 'film', 'breathless-1960'),
      text("'ı izle"),
    ])
  })

  it.each(['film', 'person', 'movement', 'collection'] as const)('accepts %s links', (type) => {
    expect(parseInlines(`[x](${type}:some-slug)`)).toEqual([link('x', type, 'some-slug')])
  })

  it('allows parentheses and a lone colon outside links', () => {
    expect(parseInlines('Godard (1930): yönetmen')).toEqual([text('Godard (1930): yönetmen')])
  })

  it('allows a less-than sign that does not start a tag', () => {
    expect(parseInlines('1 < 2 ve a <3')).toEqual([text('1 < 2 ve a <3')])
  })

  it.each([
    ['bold', 'a **bold** word'],
    ['underscore bold', 'a __bold__ word'],
    ['code', 'a `code` word'],
    ['html tag', 'a <b>bold</b> word'],
    ['html closing tag', 'a </b> word'],
    ['external link', '[x](http://example.com)'],
    ['bad slug', '[x](film:Bad Slug)'],
    ['uppercase slug', '[x](film:Bad)'],
    ['empty slug', '[x](film:)'],
    ['unknown type', '[x](genre:drama)'],
    ['empty text', '[](film:a)'],
    ['blank text', '[ ](film:a)'],
    ['unclosed bracket', 'a [b'],
    ['stray closing bracket', 'a ] b'],
    ['bracket without target', '[x] later'],
    ['nested bracket', '[a [b]](film:a)'],
    ['unclosed target', '[x](film:a'],
    ['bold in link text', '[**x**](film:a)'],
    ['code in link text', '[`x`](film:a)'],
    ['html in link text', '[<b>x](film:a)'],
    ['underscore bold in link text', '[__x__](film:a)'],
  ])('rejects %s', (_name, source) => {
    expect(() => parseInlines(source)).toThrow(TextSyntaxError)
  })

  it('names the line in the message', () => {
    expect(() => parseInlines('**x**')).toThrow(/^line 1: /)
  })
})

describe('parseBody', () => {
  it('splits paragraphs on blank lines and joins wrapped lines', () => {
    expect(parseBody('Bir\nikinci satır.\n\n\nÜç.', { headings: false })).toEqual([
      { kind: 'paragraph', inlines: [text('Bir ikinci satır.')] },
      { kind: 'paragraph', inlines: [text('Üç.')] },
    ])
  })

  it('keeps links across wrapped lines apart and merges text', () => {
    const [block] = parseBody('Önce [A](film:a)\nsonra.', { headings: false })
    expect(block).toEqual({
      kind: 'paragraph',
      inlines: [text('Önce '), link('A', 'film', 'a'), text(' sonra.')],
    })
  })

  it('parses ## lines as headings when allowed', () => {
    expect(parseBody('## Doğuşu\n\nMetin.', { headings: true })).toEqual([
      { kind: 'heading', inlines: [text('Doğuşu')] },
      { kind: 'paragraph', inlines: [text('Metin.')] },
    ])
  })

  it('accepts links in headings', () => {
    expect(parseBody('## [Yeni Dalga](movement:french-new-wave)', { headings: true })).toEqual([
      { kind: 'heading', inlines: [link('Yeni Dalga', 'movement', 'french-new-wave')] },
    ])
  })

  it('returns no blocks for an empty body', () => {
    expect(parseBody('\n\n', { headings: false })).toEqual([])
  })

  it('handles CRLF line endings', () => {
    expect(parseBody('A\r\n\r\nB', { headings: false })).toHaveLength(2)
  })

  it.each([
    ['dash list', '- bir'],
    ['star list', '* bir'],
    ['numbered list', '1. bir'],
    ['quote', '> alıntı'],
    ['h1', '# Başlık'],
    ['h3', '### Başlık'],
    ['bold', 'a **b**'],
    ['empty heading', '## '],
  ])('rejects %s', (_name, source) => {
    expect(() => parseBody(source, { headings: true })).toThrow(TextSyntaxError)
  })

  it('rejects a heading in a bio', () => {
    expect(() => parseBody('## Doğuşu', { headings: false })).toThrow(/headings/)
  })

  it('reports the 1-based line of the error', () => {
    expect(lineOf(() => parseBody('Bir.\n\nİki **x**.', { headings: false }))).toBe(3)
    expect(() => parseBody('Bir.\n- x', { headings: false })).toThrow(/^line 2: /)
  })
})

const header = [
  'lead: Bir cümle [Godard](person:jean-luc-godard).',
  'signature: [Serseri Aşıklar](film:breathless-1960)',
  'influencedBy: Neorealizm',
  'influenced: Yeni Hollywood',
].join('\n')

describe('parseMovementText', () => {
  it('parses all header keys and the body', () => {
    const parsed = parseMovementText(`${header}\n---\n## Doğuşu\n\nMetin.`)
    expect(parsed.lead).toEqual([
      text('Bir cümle '),
      link('Godard', 'person', 'jean-luc-godard'),
      text('.'),
    ])
    expect(parsed.signature).toEqual([link('Serseri Aşıklar', 'film', 'breathless-1960')])
    expect(parsed.influencedBy).toEqual([text('Neorealizm')])
    expect(parsed.influenced).toEqual([text('Yeni Hollywood')])
    expect(parsed.body).toEqual([
      { kind: 'heading', inlines: [text('Doğuşu')] },
      { kind: 'paragraph', inlines: [text('Metin.')] },
    ])
  })

  it('treats influencedBy and influenced as optional', () => {
    const minimal = header.split('\n').slice(0, 2).join('\n')
    const parsed = parseMovementText(`${minimal}\n---\nMetin.`)
    expect(parsed.influencedBy).toBeNull()
    expect(parsed.influenced).toBeNull()
    expect(parseMovementText(`${minimal}\ninfluenced: X\n---\n`).influenced).toEqual([text('X')])
  })

  it.each(['lead', 'signature'])('still requires %s', (key) => {
    const without = header
      .split('\n')
      .filter((line) => !line.startsWith(`${key}:`))
      .join('\n')
    expect(() => parseMovementText(`${without}\n---\nx`)).toThrow(/missing header key/)
  })

  it.each(['influencedBy', 'influenced'])('rejects an empty or repeated %s', (key) => {
    const line = header.split('\n').find((l) => l.startsWith(`${key}:`)) ?? ''
    expect(() => parseMovementText(`${header.replace(line, `${key}: `)}\n---\nx`)).toThrow(
      TextSyntaxError,
    )
    expect(() => parseMovementText(`${header}\n${line}\n---\nx`)).toThrow(TextSyntaxError)
  })

  it('accepts an empty body', () => {
    expect(parseMovementText(`${header}\n---\n`).body).toEqual([])
  })

  it.each([
    ['unknown key', header.replace('lead:', 'intro:') + '\n---\nx'],
    ['missing key', header.split('\n').slice(1).join('\n') + '\n---\nx'],
    ['duplicate key', `${header}\nlead: again\n---\nx`],
    ['missing separator', `${header}\n\nMetin.`],
    ['empty value', header.replace('Neorealizm', '') + '\n---\nx'],
    ['malformed header line', `${header}\nnot a header\n---\nx`],
    ['bad inline in header', header.replace('Neorealizm', '**x**') + '\n---\nx'],
    ['bad body', `${header}\n---\n- x`],
  ])('rejects %s', (_name, source) => {
    expect(() => parseMovementText(source)).toThrow(TextSyntaxError)
  })

  it('reports body lines relative to the whole file', () => {
    expect(lineOf(() => parseMovementText(`${header}\n---\nBir.\n\n- x`))).toBe(8)
  })
})
