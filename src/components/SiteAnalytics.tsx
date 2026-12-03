import { Analytics } from '@vercel/analytics/next'

// Vercel derleme sırasında NEXT_PUBLIC_VERCEL_ENV'i verir. Yerel, CI, e2e ve önizleme
// derlemeleri hiçbir şey yüklemez; çerezsiz betik ve ölçüm aynı kökendendir (CSP değişmez).
export function analyticsEnabled(vercelEnv: string | undefined): boolean {
  return vercelEnv === 'production'
}

export function SiteAnalytics() {
  return analyticsEnabled(process.env.NEXT_PUBLIC_VERCEL_ENV) ? <Analytics /> : null
}
