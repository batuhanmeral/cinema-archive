'use client'

import { ArrowLeft, ArrowRight, GalleryHorizontalEnd } from 'lucide-react'
import Link from 'next/link'
import {
  ViewTransition,
  addTransitionType,
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { HeroBackground } from '@/components/HeroBackground'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { slotAttr } from '@/lib/rotation'
import { perdeStep, swipeDirection } from '../perde-state'
import { perdeFilmsFileSchema, type PerdeFilm } from '../schemas'
import type { PerdeFrameData } from '../view-model'

import { PosterGallery, galleryCopy } from './PosterGallery'

const IDLE_DELAY_MS = 2000

// Kurosawa silmesi: ileri soldan sağa, geri sağdan sola açılır (globals.css).
const WIPE = { 'perde-next': 'perde-wipe-next', 'perde-prev': 'perde-wipe-prev', default: 'none' }
const wipeType = (direction: number) => (direction > 0 ? 'perde-next' : 'perde-prev')

// React yeni silmeyi süren geçiş bitene kadar bekletir; basılan ok süren silmeyi hemen bitirir.
function finishRunningTransition() {
  for (const animation of document.getAnimations?.() ?? []) {
    const pseudo = (animation.effect as KeyframeEffect | null)?.pseudoElement
    if (!pseudo?.startsWith('::view-transition')) continue
    try {
      animation.finish()
    } catch {
      // Sonsuz bir animasyon bitirilemez; basış yine de uygulanır.
    }
  }
}

// Önceki ve sonraki filmin posteri (yinelenmeden); tek filmlik listede boş.
function neighbours(films: PerdeFilm[], index: number): PerdeFilm[] {
  const around = [index - 1, index + 1]
    .map((i) => films[(i + films.length) % films.length]!)
    .filter((film, i, list) => film !== films[index] && list.indexOf(film) === i)
  return around.filter((film) => film.image !== null)
}
const ARROW_CLASS =
  'absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full text-arrow transition-colors duration-200 hover:bg-surface hover:text-text md:grid'

export function PerdeFrame({ frame, locale }: { frame: PerdeFrameData; locale: Locale }) {
  const root = useRef<HTMLDivElement>(null)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [galleryLoading, setGalleryLoading] = useState(false)
  const enter = useRef<HTMLButtonElement>(null)
  const [films, setFilms] = useState(frame.films)
  const [index, setIndex] = useState(0)
  const loaded = useRef<PerdeFilm[] | null>(null)
  const inFlight = useRef<Promise<void> | null>(null)
  const pending = useRef(0)
  const mounted = useRef(true)
  const pointer = useRef<{ x: number; y: number } | null>(null)

  const load = useCallback(() => {
    if (loaded.current) return Promise.resolve()
    if (inFlight.current) return inFlight.current
    inFlight.current = (async () => {
      try {
        const response = await fetch(frame.dataUrl)
        if (!response.ok) return
        const parsed = perdeFilmsFileSchema.safeParse(await response.json())
        if (!parsed.success || parsed.data.length !== frame.total || !mounted.current) return
        loaded.current = parsed.data
        const delta = pending.current
        const apply = () => {
          setFilms(parsed.data)
          setIndex(
            (current) =>
              (((current + delta) % parsed.data.length) + parsed.data.length) % parsed.data.length,
          )
        }
        // Bekleyen basışlar tek silmeyle uygulanır; net yön sıfırsa film değişmez, silme olmaz.
        if (delta === 0) apply()
        else
          startTransition(() => {
            addTransitionType(wipeType(delta))
            apply()
          })
      } catch {
        // Çevrimdışı veya bozuk JSON durumunda derleme karesi kullanılmaya devam eder.
      } finally {
        pending.current = 0
        inFlight.current = null
      }
    })()
    return inFlight.current
  }, [frame.dataUrl, frame.total])

  useEffect(() => {
    mounted.current = true
    const onIdle = () => {
      if (root.current?.checkVisibility()) void load()
    }
    const idle = typeof window.requestIdleCallback === 'function'
    const timer = idle
      ? window.requestIdleCallback(onIdle)
      : window.setTimeout(onIdle, IDLE_DELAY_MS)
    return () => {
      mounted.current = false
      if (idle) window.cancelIdleCallback(timer)
      else window.clearTimeout(timer)
    }
  }, [load])

  async function loadGallery() {
    setGalleryLoading(true)
    await load()
    if (mounted.current) setGalleryLoading(false)
  }

  function navigate(direction: -1 | 1) {
    const films = loaded.current
    if (films) {
      finishRunningTransition()
      startTransition(() => {
        addTransitionType(wipeType(direction))
        setIndex((current) => perdeStep(current, direction, films.length))
      })
    } else {
      pending.current += direction
      void load()
    }
  }

  const film = films[index]!
  const t = messages[locale].home
  // Tek sınır tüm kareyi kapsar: zemin ve metin aynı kenarla silinir. Hiçbir şey yeniden
  // bağlanmadığı için odak basılan okta kalır.
  return (
    <>
      <ViewTransition update={WIPE} default="none">
        <div
          ref={root}
          data-perde-slot={slotAttr(frame.slot)}
          role="group"
          aria-label={frame.name}
          tabIndex={0}
          className="wrap absolute inset-0 flex touch-pan-y flex-col justify-end pt-24 pb-7 outline-offset-[-4px] md:pb-14"
          onKeyDown={(event) => {
            if ((event.target as HTMLElement).closest('a')) return
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
            event.preventDefault()
            navigate(event.key === 'ArrowLeft' ? -1 : 1)
          }}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse') return
            pointer.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerCancel={() => {
            pointer.current = null
          }}
          onPointerUp={(event) => {
            if (event.pointerType === 'mouse' || !pointer.current) return
            const direction = swipeDirection(
              event.clientX - pointer.current.x,
              event.clientY - pointer.current.y,
            )
            pointer.current = null
            if (direction) navigate(direction)
          }}
        >
          <div className="absolute inset-0">
            {/* Liste yüklendiyse kare görünür ve gezinilir: poster tembel yüklenmez. */}
            <HeroBackground
              imagePath={film.image}
              sizes="100vw"
              preload={false}
              lazy={films === frame.films}
            />
          </div>
          <button
            type="button"
            aria-label={t.previousFilm}
            className={`${ARROW_CLASS} left-8`}
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={22} strokeWidth={1.5} aria-hidden />
          </button>
          <button
            type="button"
            aria-label={t.nextFilm}
            className={`${ARROW_CLASS} right-8`}
            onClick={() => navigate(1)}
          >
            <ArrowRight size={22} strokeWidth={1.5} aria-hidden />
          </button>
          <div className="relative min-w-0">
            <button
              ref={enter}
              type="button"
              aria-haspopup="dialog"
              className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-accent/60 bg-hall/75 px-4 text-sm font-semibold text-accent hover:bg-surface"
              onClick={() => {
                setGalleryOpen(true)
                void loadGallery()
              }}
            >
              <GalleryHorizontalEnd size={17} aria-hidden /> {galleryCopy[locale].enter}
            </button>
            <h1 className="font-display text-[64px] leading-[.92] font-extrabold wrap-break-word md:text-[clamp(4rem,9.2vw,8.25rem)]">
              <Link href={frame.href} className="transition-colors hover:text-accent">
                {frame.name}
              </Link>
            </h1>
            <p className="mt-4 text-[13px] text-muted md:text-[15px]">{frame.meta}</p>
            <div aria-live="polite" aria-atomic="true" className="sr-only">
              {`${film.title} · ${film.caption} · ${index + 1} / ${frame.total}`}
            </div>
            <div className="mt-7 md:mt-10">
              <div className="flex min-w-0 flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-12">
                <div className="min-w-0 max-w-[58ch]">
                  <p className="font-display text-[28px] leading-none font-bold wrap-break-word md:text-[40px]">
                    <Link href={film.href} className="transition-colors hover:text-accent">
                      {film.title}
                    </Link>
                  </p>
                  <p className="mt-2 text-[13px] text-muted md:text-sm">{film.caption}</p>
                  {film.overview && (
                    <p
                      data-overview
                      className="mt-3 line-clamp-3 text-sm leading-relaxed md:mt-4 md:text-[15px]"
                    >
                      {film.overview}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-display text-[22px] font-bold whitespace-nowrap text-muted md:text-[28px]">
                  <span className="text-text">{index + 1}</span>
                  {` / ${frame.total}`}
                </span>
              </div>
            </div>
            <p className="mt-1 text-xs text-muted md:hidden">{t.swipe}</p>
          </div>
        </div>
      </ViewTransition>
      {galleryOpen && (
        <PosterGallery
          locale={locale}
          name={frame.name}
          films={films}
          initialIndex={index}
          total={frame.total}
          loading={galleryLoading}
          retry={loadGallery}
          onExit={() => {
            setGalleryOpen(false)
            enter.current?.focus()
          }}
        />
      )}
      {/* React next/image görsellerini beklemez (onLoad verir); komşu posterler karenin
          dışında önceden yüklenir ki silme önbellekteki posteri açsın. */}
      {films !== frame.films && (
        <div hidden data-perde-preload>
          {neighbours(films, index).map((neighbour) => (
            <HeroBackground
              key={neighbour.href}
              imagePath={neighbour.image}
              sizes="100vw"
              preload={false}
              lazy={false}
            />
          ))}
        </div>
      )}
    </>
  )
}
