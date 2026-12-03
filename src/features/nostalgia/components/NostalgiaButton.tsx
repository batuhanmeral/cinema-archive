'use client'

import { useSyncExternalStore } from 'react'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { isNostalgiaOn, setNostalgia, subscribeNostalgia } from '../store'

const STYLE = {
  bar: 'inline-flex h-8 items-center px-3 transition-colors duration-200 hover:bg-surface hover:text-accent aria-pressed:text-accent',
  menu: 'block py-2.5 text-[15px] transition-colors duration-150 hover:text-accent aria-pressed:text-accent',
}

export function NostalgiaButton({ locale, variant }: { locale: Locale; variant: 'bar' | 'menu' }) {
  const on = useSyncExternalStore(subscribeNostalgia, isNostalgiaOn, () => false)
  function toggle() {
    const update = () => setNostalgia(!on)
    if (
      document.startViewTransition &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.startViewTransition(update).types?.add('nostalgia')
    } else {
      update()
    }
  }
  return (
    <button type="button" aria-pressed={on} onClick={toggle} className={STYLE[variant]}>
      {messages[locale].nav.nostalgia}
    </button>
  )
}
