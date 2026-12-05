'use client'

import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { perdeStep, swipeDirection } from '../perde-state'
import type { PerdeFilm } from '../schemas'
import styles from './PosterGallery.module.css'

export const galleryCopy = {
  tr: {
    enter: 'Sergiye gir',
    title: 'Haftanın afiş sergisi',
    inspect: 'Afişi incele',
    back: 'Duvara dön',
    exit: 'Sergiden çık',
    file: 'Film sayfası',
    retry: 'Afişleri yeniden yükle',
    loading: 'Afişler yükleniyor',
  },
  en: {
    enter: 'Enter exhibition',
    title: 'Weekly poster exhibition',
    inspect: 'Inspect poster',
    back: 'Back to the wall',
    exit: 'Leave exhibition',
    file: 'Film details',
    retry: 'Reload posters',
    loading: 'Loading posters',
  },
}

function Artwork({ film }: { film: PerdeFilm }) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  return film.posterPath && failedPath !== film.posterPath ? (
    <Image
      src={film.posterPath}
      onError={() => setFailedPath(film.posterPath ?? null)}
      fill
      sizes="(max-width: 600px) 56vw, 360px"
      alt=""
      className="object-contain"
    />
  ) : (
    <span className={styles.letterpress}>{film.title}</span>
  )
}

type Props = {
  locale: Locale
  name: string
  films: PerdeFilm[]
  initialIndex: number
  total: number
  loading: boolean
  retry: () => void
  onExit: () => void
}

export function PosterGallery({
  locale,
  name,
  films,
  initialIndex,
  total,
  loading,
  retry,
  onExit,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const [index, setIndex] = useState(initialIndex)
  const [inspect, setInspect] = useState(false)
  const film = films[index]!
  const copy = galleryCopy[locale]
  const home = messages[locale].home
  const ready = films.length === total
  const canMove = ready && films.length > 1

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      node.close()
      document.body.style.overflow = overflow
    }
  }, [])

  function exit() {
    dialog.current?.close()
    onExit()
  }

  function move(direction: -1 | 1) {
    if (!canMove || inspect) return
    setIndex((current) => perdeStep(current, direction, films.length))
  }

  return (
    <dialog
      ref={dialog}
      className={styles.gallery}
      aria-label={copy.title}
      onCancel={(event) => {
        event.preventDefault()
        if (inspect) setInspect(false)
        else exit()
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          move(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
    >
      <div className={styles.room} data-inspect={inspect}>
        <header className={styles.header}>
          <div>
            <p className={styles.kicker}>{copy.title}</p>
            <p className={styles.movement}>{name}</p>
          </div>
          <button type="button" className={styles.round} onClick={exit} aria-label={copy.exit}>
            <X aria-hidden />
          </button>
        </header>
        <div
          className={styles.wall}
          onPointerDown={(event) => {
            swiped.current = false
            if (event.pointerType !== 'mouse')
              touch.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerCancel={() => {
            touch.current = null
          }}
          onPointerUp={(event) => {
            if (!touch.current) return
            const direction = swipeDirection(
              event.clientX - touch.current.x,
              event.clientY - touch.current.y,
            )
            touch.current = null
            if (direction && canMove && !inspect) {
              swiped.current = true
              move(direction)
            }
          }}
          onClickCapture={(event) => {
            if (swiped.current) {
              swiped.current = false
              event.stopPropagation()
            }
          }}
        >
          {canMove &&
            !inspect &&
            ([-1, 1] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                tabIndex={-1}
                aria-label={films[perdeStep(index, direction, films.length)]!.title}
                className={styles.neighbour}
                data-side={direction}
                onClick={() => move(direction)}
              >
                <Artwork film={films[perdeStep(index, direction, films.length)]!} />
              </button>
            ))}
          <button
            type="button"
            className={styles.frame}
            aria-label={inspect ? copy.back : copy.inspect}
            aria-expanded={inspect}
            onClick={() => setInspect(!inspect)}
          >
            <span key={film.href} className={styles.print}>
              <Artwork film={film} />
            </span>
          </button>
        </div>
        <div className={styles.rail}>
          <button
            type="button"
            className={styles.round}
            disabled={!canMove || inspect}
            aria-label={home.previousFilm}
            onClick={() => move(-1)}
          >
            <ArrowLeft aria-hidden />
          </button>
          <div className={styles.plaque} aria-live="polite" aria-atomic="true">
            <p className={styles.number}>
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </p>
            <h2>{film.title}</h2>
            <p className={styles.caption}>{film.caption}</p>
            {inspect && (
              <div className={styles.notes}>
                {film.overview && <p>{film.overview}</p>}
                <Link href={film.href}>{copy.file}</Link>
              </div>
            )}
          </div>
          <button
            type="button"
            className={styles.round}
            disabled={!canMove || inspect}
            aria-label={home.nextFilm}
            onClick={() => move(1)}
          >
            <ArrowRight aria-hidden />
          </button>
        </div>
        <footer className={styles.footer}>
          <button type="button" onClick={() => setInspect(!inspect)}>
            <Maximize2 size={15} aria-hidden />
            {inspect ? copy.back : copy.inspect}
          </button>
          {!ready &&
            (loading ? (
              <span role="status">{copy.loading}</span>
            ) : (
              <button type="button" onClick={retry}>
                {copy.retry}
              </button>
            ))}
        </footer>
      </div>
    </dialog>
  )
}
