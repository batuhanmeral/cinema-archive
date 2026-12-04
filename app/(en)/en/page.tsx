import { HomePage } from '@/features/home/HomePage'
import { buildHomeMetadata } from '@/features/home/metadata'
import { buildHomeView } from '@/features/home/view-model'
import { getSiteEnv } from '@/lib/env'
import { PageTransition } from '@/components/PageTransition'
import { homeHref } from '@/lib/i18n/routes'

export const generateMetadata = () => buildHomeMetadata('en', getSiteEnv().siteUrl)

export default function Page() {
  return (
    <PageTransition id={homeHref('en')}>
      <HomePage view={buildHomeView('en')} locale="en" />
    </PageTransition>
  )
}
