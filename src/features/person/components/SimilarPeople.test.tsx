import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SimilarPeople } from './SimilarPeople'

const PEOPLE = [
  {
    name: 'François Truffaut',
    href: '/person/francois-truffaut',
    profilePath: null,
    note: '9 film',
    reason: 'Aynı akım',
  },
]

describe('SimilarPeople', () => {
  it('renders nothing without people', () => {
    const { container } = render(<SimilarPeople people={[]} isDirector locale="tr" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the strip with note, reason and the all-directors link for a director', () => {
    render(<SimilarPeople people={PEOPLE} isDirector locale="tr" />)
    expect(screen.getByRole('heading', { name: 'Benzer yönetmenler' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'François Truffaut' })).toHaveAttribute(
      'href',
      '/person/francois-truffaut',
    )
    expect(screen.getByText('9 film')).toBeInTheDocument()
    expect(screen.getByText('Aynı akım')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Tüm yönetmenler/ })).toHaveAttribute(
      'href',
      '/directors',
    )
  })

  it('has no all-directors link on the actor variant', () => {
    render(<SimilarPeople people={PEOPLE} isDirector={false} locale="en" />)
    expect(screen.getByRole('heading', { name: 'Similar actors' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /All directors/ })).toBeNull()
  })
})
