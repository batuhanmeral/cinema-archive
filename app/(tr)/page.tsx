import { HomePage } from '@/features/home/HomePage'
import { buildHomeMetadata } from '@/features/home/metadata'
import { buildHomeView } from '@/features/home/view-model'
import { getSiteEnv } from '@/lib/env'
import { PageTransition } from '@/components/PageTransition'
import { homeHref } from '@/lib/i18n/routes'

export const generateMetadata = () => buildHomeMetadata('tr', getSiteEnv().siteUrl)

export default function Page() {
  return (
    <PageTransition id={homeHref('tr')}>
      <HomePage view={buildHomeView('tr')} locale="tr" />
    </PageTransition>
  )
}
