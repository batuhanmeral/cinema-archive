import Image from 'next/image'

// Bulanık tam ekran arka plan; parlaklık filtresi ve örtü, açık görsellerde metni AA'da tutar.
export function HeroBackground({
  imagePath,
  sizes,
  preload = true,
  lazy = !preload,
}: {
  imagePath: string | null
  sizes: string
  preload?: boolean
  lazy?: boolean
}) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {imagePath && (
        <Image
          src={imagePath}
          alt=""
          fill
          preload={preload}
          loading={lazy ? 'lazy' : preload ? undefined : 'eager'}
          fetchPriority={preload ? undefined : 'high'}
          sizes={sizes}
          className="scale-108 object-cover blur-[2px] brightness-(--hero-poster-brightness)"
        />
      )}
      <div className="absolute inset-0 bg-hall/72" />
      <div aria-hidden data-nostalgia-layer="hero-vignette" className="absolute inset-0" />
    </div>
  )
}
