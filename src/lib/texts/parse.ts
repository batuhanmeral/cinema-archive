import { SLUG_PATTERN } from '@/data/schemas'

export type LinkType = 'film' | 'person' | 'movement' | 'collection'
export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string; target: { type: LinkType; slug: string } }
export type Block =
  { kind: 'heading'; inlines: Inline[] } | { kind: 'paragraph'; inlines: Inline[] }
export type MovementText = {
  lead: Inline[]
  signature: Inline[]
  // İsteğe bağlı başlık satırları; kaynak yoksa satır yazılmaz ve değer null olur.
  influencedBy: Inline[] | null
  influenced: Inline[] | null
  body: Block[]
}

const LINK_TYPES: readonly string[] = ['film', 'person', 'movement', 'collection']
const HEADER_KEYS = ['lead', 'signature', 'influencedBy', 'influenced'] as const
const REQUIRED_HEADER_KEYS = ['lead', 'signature'] as const
const HEADER_SEPARATOR = '---'
const HEADING_PREFIX = '## '

export class TextSyntaxError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(`line ${line}: ${message}`)
    this.name = 'TextSyntaxError'
  }
}

// Köşeli parantezin kapanışı ve hedef; hedefte boşluk ve parantez yok.
const LINK_AT_START = /^\[([^[\]]*)\]\(([^()\s]*)\)/
const BLOCK_START = [
  [/^-/, 'lists'],
  [/^\* /, 'lists'],
  [/^\d+\. /, 'lists'],
  [/^>/, 'quotes'],
] as const

function appendText(inlines: Inline[], text: string): void {
  if (!text) return
  const last = inlines.at(-1)
  if (last?.kind === 'text') last.text += text
  else inlines.push({ kind: 'text', text })
}

function parseLink(match: RegExpExecArray, line: number): Inline {
  const [, text, target] = match as unknown as [string, string, string]
  if (!text.trim()) throw new TextSyntaxError('link text is empty', line)
  for (let i = 0; i < text.length; i++) assertNoMarkup(text, i, line)
  const colon = target.indexOf(':')
  const type = colon < 0 ? target : target.slice(0, colon)
  const slug = colon < 0 ? '' : target.slice(colon + 1)
  if (!LINK_TYPES.includes(type)) {
    throw new TextSyntaxError(
      `link target "${target}" must start with film:, person:, movement: or collection:`,
      line,
    )
  }
  if (!SLUG_PATTERN.test(slug)) {
    throw new TextSyntaxError(`link slug "${slug}" is not a valid slug`, line)
  }
  return { kind: 'link', text, target: { type: type as LinkType, slug } }
}

// Vurgu, kod ve HTML yasağı; hem düz metne hem bağlantı metnine uygulanır.
function assertNoMarkup(source: string, index: number, line: number): void {
  const rest = source.slice(index)
  if (rest.startsWith('**') || rest.startsWith('__')) {
    throw new TextSyntaxError('emphasis is not allowed', line)
  }
  if (rest.startsWith('`')) throw new TextSyntaxError('code is not allowed', line)
  if (/^<[A-Za-z/]/.test(rest)) throw new TextSyntaxError('HTML is not allowed', line)
}

function parseLine(source: string, line: number): Inline[] {
  const inlines: Inline[] = []
  let buffer = ''
  for (let i = 0; i < source.length; i++) {
    const rest = source.slice(i)
    const char = source.charAt(i)
    assertNoMarkup(source, i, line)
    if (char === ']') throw new TextSyntaxError('unexpected "]"', line)
    if (char === '[') {
      const match = LINK_AT_START.exec(rest)
      if (!match) throw new TextSyntaxError('malformed link, expected [text](type:slug)', line)
      appendText(inlines, buffer)
      buffer = ''
      inlines.push(parseLink(match, line))
      i += match[0].length - 1
      continue
    }
    buffer += char
  }
  appendText(inlines, buffer)
  return inlines
}

function merge(target: Inline[], more: Inline[]): void {
  for (const inline of more) {
    if (inline.kind === 'text') appendText(target, inline.text)
    else target.push(inline)
  }
}

function splitLines(source: string): string[] {
  return source.replace(/\r\n?/g, '\n').split('\n')
}

function parseBodyLines(lines: string[], firstLine: number, headings: boolean): Block[] {
  const blocks: Block[] = []
  let paragraph: Inline[] | undefined
  const flush = () => {
    if (paragraph) blocks.push({ kind: 'paragraph', inlines: paragraph })
    paragraph = undefined
  }
  lines.forEach((raw, index) => {
    const line = firstLine + index
    if (!raw.trim()) return flush()
    if (raw.startsWith(HEADING_PREFIX)) {
      if (!headings) throw new TextSyntaxError('headings are not allowed here', line)
      const inlines = parseLine(raw.slice(HEADING_PREFIX.length), line)
      if (!inlines.length || inlines.every((i) => i.kind === 'text' && !i.text.trim())) {
        throw new TextSyntaxError('heading is empty', line)
      }
      flush()
      blocks.push({ kind: 'heading', inlines })
      return
    }
    if (raw.startsWith('#')) throw new TextSyntaxError('only "## " headings are allowed', line)
    for (const [pattern, what] of BLOCK_START) {
      if (pattern.test(raw)) throw new TextSyntaxError(`${what} are not allowed`, line)
    }
    const inlines = parseLine(raw, line)
    if (paragraph) appendText(paragraph, ' ')
    else paragraph = []
    merge(paragraph, inlines)
  })
  flush()
  return blocks
}

export function parseInlines(source: string): Inline[] {
  if (/[\r\n]/.test(source)) throw new TextSyntaxError('inline text must be one line', 1)
  return parseLine(source, 1)
}

export function parseBody(source: string, options: { headings: boolean }): Block[] {
  return parseBodyLines(splitLines(source), 1, options.headings)
}

export function parseMovementText(source: string): MovementText {
  const lines = splitLines(source)
  const separator = lines.indexOf(HEADER_SEPARATOR)
  if (separator < 0) throw new TextSyntaxError('missing "---" line after the header', lines.length)
  const values = new Map<string, Inline[]>()
  lines.slice(0, separator).forEach((raw, index) => {
    const line = index + 1
    const match = /^([A-Za-z]+): (.*)$/.exec(raw)
    if (!match) throw new TextSyntaxError('expected "key: value" in the header', line)
    const [, key, value] = match as unknown as [string, string, string]
    if (!(HEADER_KEYS as readonly string[]).includes(key)) {
      throw new TextSyntaxError(`unknown header key "${key}"`, line)
    }
    if (values.has(key)) throw new TextSyntaxError(`duplicate header key "${key}"`, line)
    if (!value.trim()) throw new TextSyntaxError(`header key "${key}" is empty`, line)
    values.set(key, parseLine(value, line))
  })
  for (const key of REQUIRED_HEADER_KEYS) {
    if (!values.has(key)) throw new TextSyntaxError(`missing header key "${key}"`, separator + 1)
  }
  const get = (key: (typeof REQUIRED_HEADER_KEYS)[number]) => values.get(key) as Inline[]
  return {
    lead: get('lead'),
    signature: get('signature'),
    influencedBy: values.get('influencedBy') ?? null,
    influenced: values.get('influenced') ?? null,
    body: parseBodyLines(lines.slice(separator + 1), separator + 2, true),
  }
}
