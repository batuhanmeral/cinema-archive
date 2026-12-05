import { Film } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

// Kart 120 px (mobil) / 156 px; TMDB yükleyicisi bunu w342'ye kadar karşılar.
const POSTER_SIZES = '(max-width: 767px) 120px, 156px'
// Üzerine gelince ya da klavyeyle odaklanınca afiş kalkar, sarı çerçeve çıkar (sahip, 2026-12-04).
const FRAME =
  'outline-2 outline-offset-3 outline-transparent transition-[translate,outline-color] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:outline-accent group-focus-within:outline-accent motion-safe:group-hover:-translate-y-2 motion-safe:group-focus-within:-translate-y-2'

export function PosterCard({
  href,
  posterPath,
  title,
  caption,
  note,
  sizes = POSTER_SIZES,
}: {
  href: string
  posterPath: string | null
  title: string
  caption: string
  note?: string
  sizes?: string
}) {
  return (
    <div className="group relative">
      {posterPath ? (
        <div className={`relative aspect-2/3 ${FRAME}`}>
          <Image src={posterPath} alt="" fill sizes={sizes} className="object-cover" />
        </div>
      ) : (
        <div
          className={`grid aspect-2/3 place-items-center border border-line text-muted ${FRAME}`}
        >
          <Film size={28} strokeWidth={1.25} aria-hidden />
        </div>
      )}
      {/* Bağlantı adı yalnızca başlık; ::after tüm kartı tıklanabilir yapar. */}
      <Link
        href={href}
        className="mt-2 block truncate text-xs font-semibold transition-colors duration-150 group-hover:text-accent after:absolute after:inset-0 md:mt-3 md:text-[13px]"
      >
        {title}
      </Link>
      {caption && <p className="truncate text-[11px] text-muted md:text-xs">{caption}</p>}
      {note && <p className="mt-1 truncate text-[11px] text-accent md:text-xs">{note}</p>}
    </div>
  )
}
