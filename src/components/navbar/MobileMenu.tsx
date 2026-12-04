'use client'

import { Menu, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { Locale } from '@/lib/i18n/locale'
import { RandomFilmButton } from '@/features/archive/components/RandomFilmButton'
import { NostalgiaButton } from '@/features/nostalgia/components/NostalgiaButton'
import { messages } from '@/lib/i18n/messages'
import { LanguageToggle, LanguageToggleFallback } from './LanguageToggle'
import { NavLinks } from './NavLinks'

const PANEL_ID = 'mobile-menu'

// open/onOpenChange verilirse durum Navbar'dadır (arama paneliyle aynı anda açılmaz).
export function MobileMenu({
  locale,
  open: controlledOpen,
  onOpenChange,
}: {
  locale: Locale
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const pathname = usePathname()
  const [ownOpen, setOwnOpen] = useState(false)
  const open = controlledOpen ?? ownOpen
  const setOpen = useCallback(
    (next: boolean) => {
      setOwnOpen(next)
      onOpenChange?.(next)
    },
    [onOpenChange],
  )
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const previousPathname = useRef(pathname)
  // Escape ve menü düğmesi kapatınca odak düğmeye döner.
  const closeAndFocus = useCallback(() => {
    setOpen(false)
    buttonRef.current?.focus()
  }, [setOpen])

  useEffect(() => {
    const changed = previousPathname.current !== pathname
    previousPathname.current = pathname
    if (open && changed) setOpen(false)
  }, [open, pathname, setOpen])

  useEffect(() => {
    if (!open || !window.matchMedia) return
    const desktop = window.matchMedia('(min-width: 768px)')
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false)
    }
    desktop.addEventListener('change', onChange)
    return () => desktop.removeEventListener('change', onChange)
  }, [open, setOpen])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, setOpen])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAndFocus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, closeAndFocus])

  const Icon = open ? X : Menu
  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={messages[locale].nav.menu}
        onClick={() => (open ? closeAndFocus() : setOpen(true))}
        className="inline-flex size-11 items-center justify-center transition-colors duration-200 hover:bg-surface hover:text-accent"
      >
        <Icon aria-hidden="true" size={24} />
      </button>
      {open && (
        // Bağlantıya tıklama menüyü kapatır; dil bağlantısı da dahil.
        <div
          ref={panelRef}
          id={PANEL_ID}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a')) setOpen(false)
          }}
          className="absolute inset-x-0 top-full border-b border-line bg-hall px-4 pt-4 pb-6"
        >
          <NavLinks locale={locale} pathname={pathname} variant="menu" />
          <div className="mt-3 flex items-center gap-4">
            <div onClick={() => setOpen(false)}>
              <RandomFilmButton locale={locale} variant="menu" />
            </div>
            <NostalgiaButton locale={locale} variant="menu" />
            <Suspense fallback={<LanguageToggleFallback locale={locale} />}>
              <LanguageToggle locale={locale} />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  )
}
