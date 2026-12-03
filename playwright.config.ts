import { defineConfig, devices } from '@playwright/test'

const LOCAL_URL = 'http://localhost:4173'
// SMOKE_URL bir dağıtımı denetler (e2e/smoke.spec.ts); o zaman yerel sunucu başlatılmaz.
const SMOKE_URL = process.env.SMOKE_URL

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: SMOKE_URL ?? LOCAL_URL, trace: 'on-first-retry' },
  // Testler statik dışa aktarımı (`out/`) sınar; önce `pnpm build` çalışmalı.
  // `/` dizin listesi kapalı olduğundan 404 döner; hazırlık için gerçek bir dosya yoklanır.
  webServer: SMOKE_URL
    ? undefined
    : {
        command: 'pnpm serve:out',
        url: `${LOCAL_URL}/tmdb-logo.svg`,
        reuseExistingServer: !process.env.CI,
      },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 780 } },
    },
  ],
})
