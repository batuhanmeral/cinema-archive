import { ViewTransition, type ReactNode } from 'react'

// Sayfa değişimi: eski sayfa salona söner, yenisi salondan açılır. Rastgele film irisle açılır.
// Anahtar sayfanın kendi yolu: filmden filme geçiş de sayfa değişimi sayılır.
// default="none": Perde gibi sayfa içi güncellemelerde sayfa bütünü canlanmaz.
export function PageTransition({ id, children }: { id: string; children: ReactNode }) {
  return (
    <ViewTransition
      key={id}
      enter={{ 'random-film': 'iris-open', default: 'page-fade-in' }}
      exit={{ 'random-film': 'iris-close', default: 'page-fade-out' }}
      default="none"
    >
      {children}
    </ViewTransition>
  )
}
