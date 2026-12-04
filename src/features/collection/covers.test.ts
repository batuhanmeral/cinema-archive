import { describe, expect, it } from 'vitest'
import { buildMovementView } from '@/features/movement/view-model'
import { store } from '@/lib/data'
import { LOCALES } from '@/lib/i18n/locale'
import { buildCollectionView } from './view-model'

// Sahip isteği (2026-12-04): koleksiyonlar aynı kapağı paylaşmaz, bir akımın kapağını da kullanmaz.
describe.each(LOCALES)('%s collection covers', (locale) => {
  const films = store.filmById
  const people = store.people()
  const collections = store.collections()
  const views = collections.map((collection) => ({
    slug: collection.slug,
    view: buildCollectionView(collection, locale, {
      films,
      people,
      genres: new Map(),
      themes: new Map(),
      collections,
    }),
  }))

  const duplicates = (images: (string | null)[]) =>
    images.filter((image, i) => image !== null && images.indexOf(image) !== i)

  it('gives every collection its own hero poster and tile image', () => {
    expect(duplicates(views.map(({ view }) => view.heroImage))).toEqual([])
    expect(duplicates(views.map(({ view }) => view.tileImage))).toEqual([])
  })

  it('never uses a movement hero image as a collection tile', () => {
    const movements = store.movements()
    const movementHeroes = new Set(
      movements.map(
        (movement) => buildMovementView(movement, locale, { films, people, movements }).heroImage,
      ),
    )
    const clashes = views.filter(({ view }) => movementHeroes.has(view.tileImage))
    expect(clashes.map(({ slug }) => slug)).toEqual([])
  })

  it('points every picked cover at a member film', () => {
    for (const { slug, filmIds, coverTmdbId } of collections) {
      if (coverTmdbId !== undefined) expect(filmIds, slug).toContain(coverTmdbId)
    }
  })
})
