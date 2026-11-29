import 'server-only'
import { store } from '@/lib/data'
import { LOCALES } from '@/lib/i18n/locale'
import { buildDirectorCards } from './view-model'

export function directorsDataUrl(file: string): string {
  return `/directors-data/${file}`
}

export function directorsDataFiles(): string[] {
  return LOCALES.map((locale) => `${locale}.json`)
}

export function directorsDataBody(file: string): unknown {
  const locale = LOCALES.find((locale) => file === `${locale}.json`)
  if (!locale) throw new Error(`Unknown directors data file: ${file}`)
  return buildDirectorCards(store.films(), store.people(), locale)
}
