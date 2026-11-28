import 'server-only'
import type { Film, Person } from '@/data/schemas'
import { store } from '@/lib/data'
import type { Locale } from '@/lib/i18n/locale'
import { texts } from '@/lib/texts/store'
import { buildPersonView, type PersonView } from './view-model'

// Kişi başına bütün filmleri taramamak için dizin bir kez kurulur (binlerce sayfa).
let filmsByPerson: Map<number, Film[]> | undefined
let archiveCountries: Set<string> | undefined

function personFilms(tmdbId: number): Film[] {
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

export function personView(person: Person, locale: Locale): PersonView {
  return buildPersonView(person, locale, {
    films: personFilms(person.tmdbId),
    people: store.people(),
    pages: store.personPages(),
    genres: store.genres(),
    themes: store.themes(),
    movements: store.movements(),
    countriesInArchive: countriesInArchive(),
    bio: person.slug ? texts.personBio(person.slug, locale) : null,
  })
}
