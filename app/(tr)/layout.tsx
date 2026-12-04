import { SkipLink } from '@/components/navbar/SkipLink'
import { ScrollReveal } from '@/components/ScrollReveal'
import { SiteAnalytics } from '@/components/SiteAnalytics'
import { Navbar } from '@/components/navbar/Navbar'
import { BUILD_TIME_MS } from '@/features/home/build-time'
import { WeekStyle } from '@/features/home/components/WeekStyle'
import { NostalgiaLayers } from '@/features/nostalgia/components/NostalgiaLayers'
import { NostalgiaScript } from '@/features/nostalgia/components/NostalgiaScript'
import { fontVariables } from '@/lib/fonts'
import { weekIndex } from '@/lib/rotation'
import '../globals.css'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="tr"
      className={fontVariables}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <NostalgiaScript />
        <WeekStyle buildWeek={weekIndex(BUILD_TIME_MS)} />
      </head>
      <body className="bg-hall font-body text-text">
        <SkipLink locale="tr" />
        <Navbar locale="tr" />
        {children}
        <ScrollReveal />
        <NostalgiaLayers />
        <SiteAnalytics />
      </body>
    </html>
  )
}
