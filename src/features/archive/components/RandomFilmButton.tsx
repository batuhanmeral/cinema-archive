'use client'

import { usePathname, useRouter } from 'next/navigation'
import { loadFilmSlugs } from '@/features/search/load'
import type { Locale } from '@/lib/i18n/locale'
import { messages } from '@/lib/i18n/messages'
import { filmHref } from '@/lib/i18n/routes'
import { currentFilmSlug, pickRandomSlug } from '../random'

// Liste yüklenirken gelen tıklamalar yok sayılır. Bayrak modül düzeyindedir: mobil menü
// kapanıp açılınca düğme yeniden oluşur, ikinci bir gezinme başlamamalı.
let opening = false

// İris ekranın ortasında kapanır. Eski görüntü sayfa içeriğinin (main#content) kutusudur;
// kaydırılmış uzun sayfada kutunun ortası ekranın dışında kalır, merkez bu yüzden ölçülür.
function setIrisCentre() {
  const top = document.getElementById('content')?.getBoundingClientRect().top ?? 0
  document.documentElement.style.setProperty('--iris-y', `${window.innerHeight / 2 - top}px`)
}

const STYLE = {
  bar: 'inline-flex h-8 items-center px-3 transition-colors duration-200 hover:bg-surface hover:text-accent',
  menu: 'block py-2.5 text-[15px] transition-colors duration-150 hover:text-accent',
}

// Film listesi ilk tıklamada yüklenir; yüklenemezse düğme sessizce bir şey yapmaz ve sonraki
// tıklamada yeniden dener. Liste yüklenirken gelen tıklamalar yok sayılır: tek gezinme olur.
// Gezinme random-film türüyle başlar; sayfa geçişi solma yerine irisi kullanır.
export function RandomFilmButton({ locale, variant }: { locale: Locale; variant: 'bar' | 'menu' }) {
  const pathname = usePathname()
  const router = useRouter()
  const open = () => {
    if (opening) return
    opening = true
    loadFilmSlugs()
      .then((slugs) => {
        const slug = pickRandomSlug(slugs, currentFilmSlug(pathname))
        if (!slug) return
        setIrisCentre()
        router.push(filmHref(locale, slug), { transitionTypes: ['random-film'] })
      })
      .catch(() => {})
      .finally(() => {
        opening = false
      })
  }
  return (
    <button type="button" onClick={open} className={STYLE[variant]}>
      {messages[locale].nav.random}
    </button>
  )
}
