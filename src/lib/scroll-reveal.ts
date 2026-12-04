// Kaydırınca belirme (sahip, 2026-12-04, "yükselerek solma"): hero'nun altındaki bloklar
// görünüm alanına girince aşağıdan kayarak belirir. Açılışta ekranda olan hiçbir şey gizlenmez;
// JavaScript yoksa ya da hareket azaltılmışsa içerik baştan görünür.
const BLOCKS = '#content > :not(:first-child) > *'
// Eşik 0 ve alt %10 payı: ekrandan uzun bloklar da bir oran eşiğine takılmadan tetiklenir.
const OBSERVER: IntersectionObserverInit = { threshold: 0, rootMargin: '0px 0px -10% 0px' }

export function startScrollReveal(): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const targets = [...document.querySelectorAll<HTMLElement>(BLOCKS)].filter(
    (el) => el.getBoundingClientRect().top > window.innerHeight,
  )
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      target.setAttribute('data-reveal', 'in')
      // Geçiş bitince öznitelik kalkar: kalıcı transform yığın bağlamı bırakmaz.
      target.addEventListener('transitionend', () => target.removeAttribute('data-reveal'), {
        once: true,
      })
    }
  }, OBSERVER)
  for (const el of targets) {
    el.setAttribute('data-reveal', 'hidden')
    observer.observe(el)
  }
  return () => {
    observer.disconnect()
    for (const el of targets) el.removeAttribute('data-reveal')
  }
}
