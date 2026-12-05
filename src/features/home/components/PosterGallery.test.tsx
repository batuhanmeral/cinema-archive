import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { PosterGallery } from './PosterGallery'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
const film = {
  title: 'Metropolis',
  href: '/film/metropolis',
  caption: 'Fritz Lang, 1927',
  overview: null,
  image: null,
  posterPath: '/poster.jpg',
}
function gallery(onExit = () => {}) {
  return render(
    <PosterGallery
      name="Expressionism"
      locale="en"
      films={[film]}
      total={1}
      initialIndex={0}
      loading={false}
      retry={() => {}}
      onExit={onExit}
    />,
  )
}
it('uses a title print when the poster request fails', () => {
  const { container } = gallery()
  fireEvent.error(container.querySelector('img')!)
  expect(screen.getByRole('button', { name: 'Inspect poster', expanded: false })).toHaveTextContent(
    film.title,
  )
})
it('releases modal focus before returning to the entrance', () => {
  const exit = vi.fn(() => document.querySelector('dialog')?.open)
  gallery(exit)
  fireEvent.click(screen.getByRole('button', { name: 'Leave exhibition' }))
  expect(exit).toHaveReturnedWith(false)
})
