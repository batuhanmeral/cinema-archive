import type { Metadata } from 'next'
import { MovementsListPage } from '@/features/movement/MovementsListPage'
import { buildMovementsListMetadata } from '@/features/movement/metadata'
import { buildMovementStrips } from '@/features/movement/view-model'
import { store } from '@/lib/data'
import { getSiteEnv } from '@/lib/env'
import { PageTransition } from '@/components/PageTransition'
import { movementsHref } from '@/lib/i18n/routes'

export function generateMetadata(): Metadata {
  return buildMovementsListMetadata('tr', getSiteEnv().siteUrl)
}

export default function Page() {
  const movements = store.movements()
  const strips = buildMovementStrips(movements, 'tr', {
    films: store.filmById,
    people: store.people(),
    movements,
  })
  return (
    <PageTransition id={movementsHref('tr')}>
      <MovementsListPage locale="tr" strips={strips} />
    </PageTransition>
  )
}
