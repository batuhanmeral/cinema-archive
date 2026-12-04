'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { startScrollReveal } from '@/lib/scroll-reveal'

// Her sayfa değişiminde yeni sayfanın blokları yeniden hazırlanır.
export function ScrollReveal() {
  const pathname = usePathname()
  useEffect(() => startScrollReveal(), [pathname])
  return null
}
