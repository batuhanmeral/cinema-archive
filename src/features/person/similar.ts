import type { Film, Movement } from '@/data/schemas'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { personHref } from '@/lib/i18n/routes'
import type { PersonViewContext } from './view-model'

export type SimilarPerson = {
  name: string
  href: string
  profilePath: string | null
  note: string
  reason: string
}

const MAX_SIMILAR = 12
// Oyuncu sayılmak için ilk 8 sırada yer almak gerekir (view-model ile aynı sınır).
const TOP_BILLED_LIMIT = 8

// Spec §5.1 madde 4: ağırlıklar.
const DIRECTOR_WEIGHTS = { movement: 3, actor: 2, composer: 2, cinematographer: 1 }
const ACTOR_WEIGHTS = { film: 2, director: 2, movement: 1 }

type FilmSet = Map<number, Set<number>>

// Bir kişinin sinyalleri: kimlik -> o kimlikle birlikte geçtiği film kimlikleri.
type Profile = {
  directedMovements: Set<number>
  topMovements: Set<number>
  directedFilms: Set<number>
  topFilms: Set<number>
  // Yönetmen olarak: yönettiği filmlerde ilk 8'de oynayanlar, müzik ve görüntü ekibi.
  actors: FilmSet
  composers: FilmSet
  cinematographers: FilmSet
  // Oyuncu olarak: ilk 8'de oynadığı filmleri yöneten yönetmenler.
  directors: FilmSet
}

type Index = {
  movements: Movement[]
  profiles: Map<number, Profile>
  filmCount: Map<number, number>
  films: Map<number, Film>
  directorsByMovement: Map<number, Set<number>>
  directorsByActor: Map<number, Set<number>>
  directorsByComposer: Map<number, Set<number>>
  directorsByCinematographer: Map<number, Set<number>>
  actorsByFilm: Map<number, Set<number>>
  actorsByDirector: Map<number, Set<number>>
  actorsByMovement: Map<number, Set<number>>
}

function addTo<K, V>(map: Map<K, Set<V>>, key: K, value: V): void {
  const set = map.get(key)
  if (set) set.add(value)
  else map.set(key, new Set([value]))
}

function emptyProfile(): Profile {
  return {
    directedMovements: new Set(),
    topMovements: new Set(),
    directedFilms: new Set(),
    topFilms: new Set(),
    actors: new Map(),
    composers: new Map(),
    cinematographers: new Map(),
    directors: new Map(),
  }
}

function buildIndex(films: Film[], movements: Movement[]): Index {
  const index: Index = {
    movements,
    profiles: new Map(),
    filmCount: new Map(),
    films: new Map(films.map((film) => [film.tmdbId, film])),
    directorsByMovement: new Map(),
    directorsByActor: new Map(),
    directorsByComposer: new Map(),
    directorsByCinematographer: new Map(),
    actorsByFilm: new Map(),
    actorsByDirector: new Map(),
    actorsByMovement: new Map(),
  }
  const profile = (id: number): Profile => {
    let found = index.profiles.get(id)
    if (!found) index.profiles.set(id, (found = emptyProfile()))
    return found
  }
  const movementsOfFilm = new Map<number, number[]>()
  movements.forEach((movement, i) => {
    for (const id of movement.filmIds)
      movementsOfFilm.set(id, [...(movementsOfFilm.get(id) ?? []), i])
  })

  for (const film of films) {
    const id = film.tmdbId
    const filmMovements = movementsOfFilm.get(id) ?? []
    const idsOf = (job: string) =>
      new Set(film.crew.filter((member) => member.job === job).map((member) => member.personId))
    const directors = idsOf('director')
    const composers = idsOf('composer')
    const cinematographers = idsOf('cinematographer')
    const actors = new Set(
      film.cast
        .filter((member) => member.order < TOP_BILLED_LIMIT)
        .map((member) => member.personId),
    )
    const everyone = new Set([...film.crew, ...film.cast].map((member) => member.personId))
    for (const person of everyone)
      index.filmCount.set(person, (index.filmCount.get(person) ?? 0) + 1)

    for (const director of directors) {
      const p = profile(director)
      p.directedFilms.add(id)
      for (const m of filmMovements) {
        p.directedMovements.add(m)
        addTo(index.directorsByMovement, m, director)
      }
      for (const actor of actors) {
        addTo(p.actors, actor, id)
        addTo(index.directorsByActor, actor, director)
      }
      for (const composer of composers) {
        addTo(p.composers, composer, id)
        addTo(index.directorsByComposer, composer, director)
      }
      for (const cinematographer of cinematographers) {
        addTo(p.cinematographers, cinematographer, id)
        addTo(index.directorsByCinematographer, cinematographer, director)
      }
    }
    for (const actor of actors) {
      const p = profile(actor)
      p.topFilms.add(id)
      addTo(index.actorsByFilm, id, actor)
      for (const m of filmMovements) {
        p.topMovements.add(m)
        addTo(index.actorsByMovement, m, actor)
      }
      for (const director of directors) {
        addTo(p.directors, director, id)
        addTo(index.actorsByDirector, director, actor)
      }
    }
  }
  return index
}

// Bir derleme boyunca binlerce sayfa için dizin bir kez kurulur; anahtar film listesidir.
const indexes = new WeakMap<Film[], Index>()

function indexFor(ctx: PersonViewContext): Index {
  const cached = indexes.get(ctx.films)
  if (cached && cached.movements === ctx.movements) return cached
  const built = buildIndex(ctx.films, ctx.movements)
  indexes.set(ctx.films, built)
  return built
}

type Signal = {
  weight: number
  // Eşit ağırlıkta spec'teki sıra.
  order: number
  // Aynı türde en çok ortak film, sonra düşük TMDB kimliği.
  shared: number
  id: number
  text: string
}

function strongest(signals: Signal[]): Signal | undefined {
  return signals.sort(
    (a, b) => b.weight - a.weight || a.order - b.order || b.shared - a.shared || a.id - b.id,
  )[0]
}

type Candidate = {
  id: number
  movement: boolean
  // Ortak kişi veya film kimliği -> iki tarafın ortak film sayısı toplamı.
  actors: Map<number, number>
  composers: Map<number, number>
  cinematographers: Map<number, number>
  films: Map<number, number>
  directors: Map<number, number>
}

function candidateFor(map: Map<number, Candidate>, id: number): Candidate {
  let found = map.get(id)
  if (!found) {
    found = {
      id,
      movement: false,
      actors: new Map(),
      composers: new Map(),
      cinematographers: new Map(),
      films: new Map(),
      directors: new Map(),
    }
    map.set(id, found)
  }
  return found
}

function directorCandidates(self: number, me: Profile, index: Index): Map<number, Candidate> {
  const found = new Map<number, Candidate>()
  for (const m of me.directedMovements) {
    for (const id of index.directorsByMovement.get(m) ?? []) {
      if (id !== self) candidateFor(found, id).movement = true
    }
  }
  const byKind = [
    [me.actors, index.directorsByActor, 'actors'],
    [me.composers, index.directorsByComposer, 'composers'],
    [me.cinematographers, index.directorsByCinematographer, 'cinematographers'],
  ] as const
  for (const [mine, inverted, kind] of byKind) {
    for (const [shared, films] of mine) {
      for (const id of inverted.get(shared) ?? []) {
        if (id === self) continue
        const theirs = index.profiles.get(id)?.[kind].get(shared)
        if (theirs) candidateFor(found, id)[kind].set(shared, films.size + theirs.size)
      }
    }
  }
  return found
}

function actorCandidates(self: number, me: Profile, index: Index): Map<number, Candidate> {
  const found = new Map<number, Candidate>()
  for (const film of me.topFilms) {
    for (const id of index.actorsByFilm.get(film) ?? []) {
      if (id !== self) candidateFor(found, id).films.set(film, 1)
    }
  }
  for (const [director, films] of me.directors) {
    for (const id of index.actorsByDirector.get(director) ?? []) {
      if (id === self) continue
      const theirs = index.profiles.get(id)?.directors.get(director)
      if (theirs) candidateFor(found, id).directors.set(director, films.size + theirs.size)
    }
  }
  for (const m of me.topMovements) {
    for (const id of index.actorsByMovement.get(m) ?? []) {
      if (id !== self) candidateFor(found, id).movement = true
    }
  }
  return found
}

function scoreOf(candidate: Candidate, isDirector: boolean): number {
  if (isDirector) {
    const w = DIRECTOR_WEIGHTS
    return (
      (candidate.movement ? w.movement : 0) +
      candidate.actors.size * w.actor +
      candidate.composers.size * w.composer +
      candidate.cinematographers.size * w.cinematographer
    )
  }
  const w = ACTOR_WEIGHTS
  return (
    candidate.films.size * w.film +
    candidate.directors.size * w.director +
    (candidate.movement ? w.movement : 0)
  )
}

export function similarPeople(
  person: { tmdbId: number },
  ctx: PersonViewContext,
  locale: Locale,
): SimilarPerson[] {
  const index = indexFor(ctx)
  const me = index.profiles.get(person.tmdbId)
  if (!me) return []
  const isDirector = me.directedFilms.size > 0
  const t = messages[locale].person.similar
  const nameOf = (id: number) => ctx.people.get(id)?.name
  const people = (
    map: Map<number, number>,
    weight: number,
    order: number,
    text: (n: string) => string,
  ) =>
    [...map].flatMap(([id, shared]): Signal[] => {
      const name = nameOf(id)
      return name ? [{ weight, order, shared, id, text: text(name) }] : []
    })
  const films = (map: Map<number, number>): Signal[] =>
    [...map].flatMap(([id, shared]): Signal[] => {
      const title = index.films.get(id)?.title[locale]
      return title
        ? [{ weight: ACTOR_WEIGHTS.film, order: 0, shared, id, text: t.reasons.film(title) }]
        : []
    })

  const candidates = isDirector
    ? directorCandidates(person.tmdbId, me, index)
    : actorCandidates(person.tmdbId, me, index)

  const ranked = [...candidates.values()].flatMap((candidate) => {
    const other = ctx.people.get(candidate.id)
    if (!other?.slug) return []
    // Aday havuzu: yönetmen sayfasında yönetmenler, oyuncu sayfasında ilk 8'de oynayanlar.
    const profile = index.profiles.get(candidate.id)
    if (!profile || (isDirector ? profile.directedFilms.size === 0 : profile.topFilms.size === 0)) {
      return []
    }
    const score = scoreOf(candidate, isDirector)
    if (score <= 0) return []
    const w = isDirector ? DIRECTOR_WEIGHTS : ACTOR_WEIGHTS
    const signals: Signal[] = isDirector
      ? [
          ...(candidate.movement
            ? [{ weight: w.movement, order: 0, shared: 0, id: 0, text: t.reasons.movement }]
            : []),
          ...people(candidate.actors, DIRECTOR_WEIGHTS.actor, 1, t.reasons.actor),
          ...people(candidate.composers, DIRECTOR_WEIGHTS.composer, 2, t.reasons.composer),
          ...people(
            candidate.cinematographers,
            DIRECTOR_WEIGHTS.cinematographer,
            3,
            t.reasons.cinematographer,
          ),
        ]
      : [
          ...films(candidate.films),
          ...people(candidate.directors, ACTOR_WEIGHTS.director, 1, t.reasons.director),
          ...(candidate.movement
            ? [
                {
                  weight: ACTOR_WEIGHTS.movement,
                  order: 2,
                  shared: 0,
                  id: 0,
                  text: t.reasons.movement,
                },
              ]
            : []),
        ]
    const reason = strongest(signals)
    if (!reason) return []
    return [{ other, score, reason: reason.text, count: index.filmCount.get(other.tmdbId) ?? 0 }]
  })

  return ranked
    .sort((a, b) => b.score - a.score || b.count - a.count || a.other.tmdbId - b.other.tmdbId)
    .slice(0, MAX_SIMILAR)
    .map(({ other, reason, count }) => ({
      name: other.name,
      href: personHref(locale, other.slug as string),
      profilePath: other.profilePath,
      note: t.filmCount(count),
      reason,
    }))
}
