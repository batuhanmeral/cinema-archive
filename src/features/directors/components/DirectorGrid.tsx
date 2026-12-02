'use client'

import { useState } from 'react'
import { PortraitCard } from '@/components/PortraitCard'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { PAGE_SIZE, directorCardsSchema, type DirectorGridCard } from '../schemas'

// Dosya ilk tıklamada bir kez çekilir; başarısız çekim önbellekte kalmaz.
const cache = new Map<string, Promise<DirectorGridCard[]>>()

async function fetchAll(url: string): Promise<DirectorGridCard[]> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`)
  const parsed = directorCardsSchema.safeParse(await response.json())
  if (!parsed.success) throw new Error('Malformed directors data')
  return parsed.data
}

function loadAll(url: string): Promise<DirectorGridCard[]> {
  const cached = cache.get(url)
  if (cached) return cached
  const promise = fetchAll(url)
  cache.set(url, promise)
  promise.catch(() => cache.delete(url))
  return promise
}

export function DirectorGrid({
  initial,
  total,
  url,
  locale,
}: {
  initial: DirectorGridCard[]
  total: number
  url: string
  locale: Locale
}) {
  const [all, setAll] = useState<DirectorGridCard[] | null>(null)
  const [shown, setShown] = useState(initial.length)
  const [busy, setBusy] = useState(false)
  const cards = all ?? initial

  const showMore = async () => {
    if (busy) return
    setBusy(true)
    try {
      const loaded = all ?? (await loadAll(url))
      setAll(loaded)
      setShown((n) => Math.min(n + PAGE_SIZE, loaded.length))
    } catch {
      // Düğme durur; sonraki tıklama yeniden dener.
    } finally {
      setBusy(false)
    }
  }

  const visible = cards.slice(0, shown)
  return (
    <>
      <ul className="wrap grid grid-cols-2 gap-x-4 gap-y-8 pb-16 md:grid-cols-[repeat(auto-fill,minmax(160px,1fr))] md:gap-x-5 md:gap-y-9">
        {visible.map((card, index) => (
          <li key={card.href} className="min-w-0">
            <PortraitCard {...card} priority={index < 2} />
          </li>
        ))}
      </ul>
      {shown < total && (
        <button
          type="button"
          onClick={showMore}
          disabled={busy}
          className="mx-auto mb-16 block h-11 border border-line px-6 text-sm transition-colors duration-150 hover:border-accent hover:text-accent"
        >
          {messages[locale].directors.showMore}
        </button>
      )}
    </>
  )
}
