import { describe, expect, it } from 'vitest'
import { makeFilm, makePerson } from '@/data/fixtures'
import { buildDirectorCards } from './view-model'

const people = new Map([
  [1, makePerson({ tmdbId: 1, name: 'Çağan', slug: 'cagan', profilePath: '/c.jpg' })],
  [2, makePerson({ tmdbId: 2, name: 'Zed', slug: 'zed', profilePath: null })],
  [3, makePerson({ tmdbId: 3, name: 'Abel', slug: 'abel' })],
  [4, makePerson({ tmdbId: 4, name: 'Abel', slug: 'abel-2' })],
  [5, makePerson({ tmdbId: 5, name: 'Busy', slug: 'busy' })],
])
const dir = (personId: number) => ({ personId, job: 'director' as const })

describe('buildDirectorCards', () => {
  const films = [
    makeFilm({ tmdbId: 10, crew: [dir(5), dir(5), dir(4)] }),
    makeFilm({ tmdbId: 11, crew: [dir(5), dir(2)] }),
    makeFilm({ tmdbId: 12, crew: [dir(1), dir(3), { personId: 99, job: 'writer' }] }),
  ]

  it('orders by films directed, then locale name, then id, each director once', () => {
    const cards = buildDirectorCards(films, people, 'tr')
    expect(cards.map((card) => card.name)).toEqual(['Busy', 'Abel', 'Abel', 'Çağan', 'Zed'])
    expect(cards.map((card) => card.href)).toEqual([
      '/person/busy',
      '/person/abel',
      '/person/abel-2',
      '/person/cagan',
      '/person/zed',
    ])
    expect(cards[0]!.note).toBe('2 film')
    expect(cards[4]!.profilePath).toBeNull()
  })

  it('builds locale links and skips people without a page', () => {
    const noPage = new Map(people).set(2, makePerson({ tmdbId: 2, name: 'Zed', slug: null }))
    const cards = buildDirectorCards(films, noPage, 'en')
    expect(cards.map((card) => card.name)).not.toContain('Zed')
    expect(cards[0]!.href).toBe('/en/person/busy')
    expect(cards[0]!.note).toBe('2 films')
  })
})
