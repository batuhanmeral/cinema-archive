import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MovementStory } from './MovementStory'
import type { MovementIndexRow } from '../view-model'

const story = {
  lead: [{ kind: 'text' as const, text: 'Lead sentence.' }],
  blocks: [
    { kind: 'heading' as const, inlines: [{ kind: 'text' as const, text: 'Origins' }] },
    {
      kind: 'paragraph' as const,
      inlines: [
        { kind: 'text' as const, text: 'See ' },
        {
          kind: 'link' as const,
          text: 'Godard',
          target: { type: 'person' as const, slug: 'jean-luc-godard' },
        },
      ],
    },
  ],
}

const rows: MovementIndexRow[] = [
  { key: 'years', label: 'Years', items: [{ text: '1958–1966' }] },
  {
    key: 'influencedBy',
    label: 'Influenced by',
    items: [],
    inlines: [
      { kind: 'link', text: 'Film noir', target: { type: 'collection', slug: 'film-noir' } },
    ],
  },
]

describe('MovementStory', () => {
  it('renders the story heading, lead, sub-headings and linked body', () => {
    render(<MovementStory story={story} rows={rows} locale="en" />)
    expect(screen.getByRole('heading', { level: 2, name: 'The story' })).toBeVisible()
    expect(screen.getByText('Lead sentence.')).toBeVisible()
    expect(screen.getByRole('heading', { level: 3, name: 'Origins' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Godard' })).toHaveAttribute(
      'href',
      '/en/person/jean-luc-godard',
    )
  })

  it('renders index rows, with links inside text rows', () => {
    render(<MovementStory story={story} rows={rows} locale="en" />)
    expect(screen.getByText('Years')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Film noir' })).toHaveAttribute(
      'href',
      '/en/collection/film-noir',
    )
  })
})
