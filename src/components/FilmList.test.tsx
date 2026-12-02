import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FilmList, type FilmListRow } from './FilmList'

const rows: FilmListRow[] = [
  {
    number: 1,
    href: '/film/breathless-1960',
    posterPath: null,
    title: 'Serseri Aşıklar',
    year: 1960,
    originalTitle: 'À bout de souffle',
    overview: 'Bir özet.',
    credit: [{ text: 'Yönetmen, Senaryo · Ferdinand' }],
    genres: [{ text: 'Suç', href: '/archive?genre=80' }],
    themes: [{ text: 'Paris', href: '/archive?theme=5' }],
  },
  {
    number: 2,
    href: '/film/contempt-1963',
    posterPath: null,
    title: 'Nefret',
    year: 1963,
    originalTitle: null,
    overview: null,
    credit: [{ text: 'Jean-Luc Godard', href: '/person/jean-luc-godard' }],
    genres: [],
    themes: [],
  },
]

describe('FilmList', () => {
  it('heads the credit column with the role label', () => {
    render(<FilmList rows={rows} locale="tr" roleColumn="role" />)
    for (const label of ['Sıra', 'Film', 'Görevi', 'Tür', 'Tema']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    expect(screen.queryByText('Yönetmen')).not.toBeInTheDocument()
  })

  it('heads the credit column with the director label', () => {
    render(<FilmList rows={rows} locale="en" roleColumn="director" />)
    for (const label of ['No.', 'Film', 'Director', 'Genre', 'Theme']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it('shows a plain credit as text', () => {
    render(<FilmList rows={rows} locale="tr" roleColumn="role" />)
    const row = screen.getByRole('link', { name: /Serseri Aşıklar/ }).closest('li') as HTMLElement
    expect(row).toHaveTextContent('Yönetmen, Senaryo · Ferdinand')
    expect(within(row).queryByRole('link', { name: /Yönetmen/ })).not.toBeInTheDocument()
  })

  it('keeps cell links above the row link', () => {
    render(<FilmList rows={rows} locale="tr" roleColumn="director" />)
    const film = screen.getByRole('link', { name: /Nefret/ })
    expect(film).toHaveAttribute('href', '/film/contempt-1963')
    const row = film.closest('li') as HTMLElement
    const person = within(row).getByRole('link', { name: 'Jean-Luc Godard' })
    expect(person).toHaveAttribute('href', '/person/jean-luc-godard')
    expect(film).not.toContainElement(person)
    expect(person.parentElement).toHaveClass('relative', 'z-10')
    const genre = screen.getByRole('link', { name: 'Suç' })
    expect(genre.parentElement).toHaveClass('relative', 'z-10')
  })
})
