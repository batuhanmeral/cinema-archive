import { describe, expect, it } from 'vitest'
import { store } from '@/lib/data'
import { LOCALES } from '@/lib/i18n/locale'
import { texts } from './store'

describe.each(LOCALES)('%s archive content', (locale) => {
  it('has a history for each movement and a description for each collection', () => {
    for (const { slug } of store.movements()) {
      expect(texts.movementText(slug, locale)?.body.length, slug).toBeGreaterThan(0)
    }
    for (const { slug } of store.collections()) {
      expect(texts.collectionDescription(slug, locale)?.trim(), slug).toBeTruthy()
    }
  })

  it('has a biography for everyone who directed at least three archive films', () => {
    const counts = new Map<number, number>()
    for (const film of store.films()) {
      const directors = film.crew.filter((member) => member.job === 'director')
      for (const id of new Set(directors.map((member) => member.personId))) {
        counts.set(id, (counts.get(id) ?? 0) + 1)
      }
    }
    for (const [id, count] of counts) {
      if (count < 3) continue
      const person = store.people().get(id)
      const bio = person?.slug && texts.personBio(person.slug, locale)
      expect(bio?.length, person?.name ?? String(id)).toBeGreaterThan(0)
    }
  })
})
