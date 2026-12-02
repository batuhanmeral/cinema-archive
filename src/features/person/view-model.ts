import type { CrewJob, Film, Genre, Movement, Person, PersonPage, Theme } from '@/data/schemas'
import type { FilmListRow } from '@/components/FilmList'
import { presentOverview } from '@/features/film/view-model'
import { countryName } from '@/lib/i18n/display-names'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { filmHref, movementHref } from '@/lib/i18n/routes'
import { archiveLink, genreLinks, themeLinks, type LinkItem } from '@/lib/link-items'
import type { Block } from '@/lib/texts/parse'
import { formatPartialDate, yearOf } from './dates'

export type PersonIndexKey = 'born' | 'died' | 'country' | 'roles' | 'movements'

export type PersonIndexRow = { key: PersonIndexKey; label: string; items: LinkItem[] }

export type PersonView = {
  name: string
  meta: string
  heroImage: string | null
  portrait: string | null
  index: PersonIndexRow[]
  bio: Block[] | null
  films: FilmListRow[]
  isDirector: boolean
}

export type PersonViewContext = {
  // Kişinin geçtiği filmleri içeren herhangi bir film listesi; görevler burada yeniden süzülür.
  films: Film[]
  people: Map<number, Person>
  pages: Map<number, PersonPage>
  genres: Map<number, Genre>
  themes: Map<number, Theme>
  movements: Movement[]
  // Arşivde en az bir filmi olan ülkeler; yalnızca bunlar arşiv süzgecine bağlanır.
  countriesInArchive: Set<string>
  bio: Block[] | null
}

const META_SEPARATOR = ' · '
const ROLE_SEPARATOR = ', '
const CHARACTER_SEPARATOR = ' / '
// Görev sırası sabittir (spec §4.4); oyunculuk en sona eklenir.
const CREW_ORDER: readonly CrewJob[] = [
  'director',
  'writer',
  'producer',
  'cinematographer',
  'composer',
]
// Oyuncu sayfasının akımları yalnızca ilk 8 sırada oynadığı filmlerden gelir.
const TOP_BILLED_LIMIT = 8

type Credit = {
  film: Film
  jobs: Set<CrewJob>
  characters: string[]
  acted: boolean
  topBilled: boolean
}

// Bir film, kişinin o filmdeki görev sayısından bağımsız olarak tek kez yer alır.
function creditsOf(personId: number, films: Film[], locale: Locale): Credit[] {
  return films
    .flatMap((film): Credit[] => {
      const jobs = new Set(
        film.crew.filter((member) => member.personId === personId).map((member) => member.job),
      )
      const cast = film.cast.filter((member) => member.personId === personId)
      if (jobs.size === 0 && cast.length === 0) return []
      return [
        {
          film,
          jobs,
          characters: [...new Set(cast.map((member) => member.character.trim()).filter(Boolean))],
          acted: cast.length > 0,
          topBilled: cast.some((member) => member.order < TOP_BILLED_LIMIT),
        },
      ]
    })
    .sort(
      (a, b) =>
        a.film.year - b.film.year ||
        a.film.title[locale].localeCompare(b.film.title[locale], locale) ||
        a.film.tmdbId - b.film.tmdbId,
    )
}

// Saklanan ülkeler, kişinin filmlerinde kaç kez geçtiklerine göre sıralanır; eşitlikte sıra korunur.
function orderedCountries(page: PersonPage | undefined, credits: Credit[]): string[] {
  if (!page) return []
  const filmCount = (code: string) =>
    credits.filter((credit) => credit.film.countries.includes(code)).length
  const counts = new Map(page.countries.map((code) => [code, filmCount(code)]))
  return [...page.countries].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0))
}

function yearsText(page: PersonPage | undefined, locale: Locale): string | null {
  if (!page?.born) return null
  const born = yearOf(page.born)
  return page.died ? `${born}–${yearOf(page.died)}` : messages[locale].person.born(born)
}

function metaLine(
  isDirector: boolean,
  page: PersonPage | undefined,
  countries: string[],
  filmCount: number,
  locale: Locale,
): string {
  const t = messages[locale].person
  const [country] = countries
  return [
    isDirector ? t.roles.director : t.roles.actor,
    yearsText(page, locale),
    country ? countryName(country, locale) : null,
    t.filmCount(filmCount),
  ]
    .filter((part) => part !== null)
    .join(META_SEPARATOR)
}

// Kahraman: en çok oy alan filmin bu dildeki afişi, yoksa öbür dildeki, yoksa ilk sahnesi.
function heroImage(credits: Credit[], locale: Locale): string | null {
  const other: Locale = locale === 'tr' ? 'en' : 'tr'
  const byVotes = credits
    .map((credit) => credit.film)
    .sort((a, b) => b.voteCount - a.voteCount || a.tmdbId - b.tmdbId)
  for (const film of byVotes) {
    const image = film.poster[locale] ?? film.poster[other] ?? film.backdrops[0]
    if (image) return image
  }
  return null
}

function dateText(
  date: string | null,
  place: PersonPage['birthPlace'],
  locale: Locale,
): LinkItem[] {
  const text = [date ? formatPartialDate(date, locale) : null, place?.[locale] ?? null]
    .filter((part) => part !== null)
    .join(ROLE_SEPARATOR)
  return text ? [{ text }] : []
}

function rolesOf(credits: Credit[], locale: Locale): string[] {
  const labels = messages[locale].person.roles
  const crew = CREW_ORDER.filter((job) => credits.some((credit) => credit.jobs.has(job)))
  return [
    ...crew.map((job) => labels[job]),
    ...(credits.some((credit) => credit.acted) ? [labels.actor] : []),
  ]
}

// Yönetmenin akımları yönettiği filmlerden, oyuncununkiler ilk 8 sırada oynadığı filmlerden.
function movementLinks(
  credits: Credit[],
  isDirector: boolean,
  movements: Movement[],
  locale: Locale,
): LinkItem[] {
  const ids = new Set(
    credits
      .filter((credit) => (isDirector ? credit.jobs.has('director') : credit.topBilled))
      .map((credit) => credit.film.tmdbId),
  )
  return movements
    .filter((movement) => movement.filmIds.some((id) => ids.has(id)))
    .map((movement) => ({
      text: movement.name[locale],
      href: movementHref(locale, movement.slug),
    }))
}

function buildIndex(
  page: PersonPage | undefined,
  countries: string[],
  credits: Credit[],
  isDirector: boolean,
  locale: Locale,
  ctx: PersonViewContext,
): PersonIndexRow[] {
  const labels = messages[locale].person.index
  const rows: [PersonIndexKey, LinkItem[]][] = [
    ['born', page ? dateText(page.born, page.birthPlace, locale) : []],
    ['died', page ? dateText(page.died, page.deathPlace, locale) : []],
    [
      'country',
      countries.map((code) =>
        ctx.countriesInArchive.has(code)
          ? archiveLink(locale, { country: code }, countryName(code, locale))
          : { text: countryName(code, locale) },
      ),
    ],
    ['roles', rolesOf(credits, locale).map((text) => ({ text }))],
    ['movements', movementLinks(credits, isDirector, ctx.movements, locale)],
  ]
  return rows
    .filter(([, items]) => items.length > 0)
    .map(([key, items]) => ({ key, label: labels[key], items }))
}

// "Yönetmen, Senaryo · Ferdinand": önce ekip görevleri, sonra canlandırdığı karakterler.
function creditText(credit: Credit, locale: Locale): string {
  const labels = messages[locale].person.roles
  const crew = CREW_ORDER.filter((job) => credit.jobs.has(job))
    .map((job) => labels[job])
    .join(ROLE_SEPARATOR)
  const cast = credit.acted
    ? credit.characters.length > 0
      ? credit.characters.join(CHARACTER_SEPARATOR)
      : labels.actor
    : ''
  return [crew, cast].filter(Boolean).join(META_SEPARATOR)
}

function filmRow(
  credit: Credit,
  number: number,
  locale: Locale,
  ctx: PersonViewContext,
): FilmListRow {
  const { film } = credit
  const title = film.title[locale]
  return {
    number,
    href: filmHref(locale, film.slug),
    posterPath: film.poster[locale],
    title,
    year: film.year,
    originalTitle: film.originalTitle === title ? null : film.originalTitle,
    overview: presentOverview(film, locale),
    credit: [{ text: creditText(credit, locale) }],
    genres: genreLinks(film.genreIds, locale, ctx.genres),
    themes: themeLinks(film.keywordIds, locale, ctx.themes),
  }
}

export function buildPersonView(
  person: Person,
  locale: Locale,
  ctx: PersonViewContext,
): PersonView {
  const credits = creditsOf(person.tmdbId, ctx.films, locale)
  const page = ctx.pages.get(person.tmdbId)
  const isDirector = credits.some((credit) => credit.jobs.has('director'))
  const countries = orderedCountries(page, credits)
  return {
    name: person.name,
    meta: metaLine(isDirector, page, countries, credits.length, locale),
    heroImage: heroImage(credits, locale),
    portrait: person.profilePath,
    index: buildIndex(page, countries, credits, isDirector, locale, ctx),
    bio: ctx.bio,
    films: credits.map((credit, i) => filmRow(credit, i + 1, locale, ctx)),
    isDirector,
  }
}
