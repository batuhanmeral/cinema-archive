import 'server-only'
import type { Film, Person } from '@/data/schemas'
import { store } from '@/lib/data'
import type { Locale } from '@/lib/i18n/locale'
import { texts } from '@/lib/texts/store'
import { similarPeople, type SimilarPerson } from './similar'
import { buildPersonView, type PersonView, type PersonViewContext } from './view-model'

// Kişi başına bütün filmleri taramamak için dizin bir kez kurulur (binlerce sayfa).
let filmsByPerson: Map<number, Film[]> | undefined
let archiveCountries: Set<string> | undefined

export function personFilms(tmdbId: number): Film[] {
  if (!filmsByPerson) {
    const index = new Map<number, Film[]>()
    for (const film of store.films()) {
      const ids = new Set([...film.crew, ...film.cast].map((member) => member.personId))
      for (const id of ids) index.set(id, [...(index.get(id) ?? []), film])
    }
    filmsByPerson = index
  }
  return filmsByPerson.get(tmdbId) ?? []
}

function countriesInArchive(): Set<string> {
  return (archiveCountries ??= new Set(store.films().flatMap((film) => film.countries)))
}

export function pagePeople(): Person[] {
  return [...store.people().values()].filter((person) => person.slug !== null)
}

export function personBySlug(slug: string): Person | undefined {
  return store.personBySlug(slug)
}

function context(person: Person, locale: Locale, films: Film[]): PersonViewContext {
  return {
    films,
    people: store.people(),
    pages: store.personPages(),
    genres: store.genres(),
    themes: store.themes(),
    movements: store.movements(),
    countriesInArchive: countriesInArchive(),
    bio: person.slug ? texts.personBio(person.slug, locale) : null,
  }
}

export function personView(person: Person, locale: Locale): PersonView {
  return buildPersonView(person, locale, context(person, locale, personFilms(person.tmdbId)))
}

// Benzer kişiler bütün arşivi görür; dizin `similar.ts` içinde bir kez kurulur.
export function personSimilar(person: Person, locale: Locale): SimilarPerson[] {
  return similarPeople(person, context(person, locale, store.films()), locale)
}
