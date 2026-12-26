import { expect, type Page, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { lockFileSchema } from '../pipeline/schemas'

type TransitionAnimation = { pseudo: string; name: string; duration: number }
type Probe = { animations: Map<string, TransitionAnimation>; started: number }

const STALKER_TMDB_ID = 1398
const lock = lockFileSchema.parse(JSON.parse(readFileSync('data/lock.json', 'utf8')))
const stalker = lock.films.find((film) => film.tmdbId === STALKER_TMDB_ID)!.slug

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Transitions are checked once, on desktop')
})

// Samples document.getAnimations() on every frame and counts started same-document view
// transitions. Runs in the page, either now (evaluate) or at document start (addInitScript).
function installProbe() {
  const probe = { animations: new Map(), started: 0 }
  Object.defineProperty(window, '__transitionProbe', { value: probe, configurable: true })
  const start = document.startViewTransition?.bind(document)
  if (start) {
    document.startViewTransition = ((...args: Parameters<typeof start>) => {
      probe.started += 1
      return start(...args)
    }) as typeof start
  }
  const sample = () => {
    for (const animation of document.getAnimations()) {
      const effect = animation.effect as KeyframeEffect | null
      const pseudo = effect?.pseudoElement ?? ''
      if (!pseudo.startsWith('::view-transition')) continue
      const name = animation instanceof CSSAnimation ? animation.animationName : ''
      const duration = Number(effect!.getTiming().duration)
      probe.animations.set(`${pseudo}|${name}`, { pseudo, name, duration })
    }
    requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
}

const readProbe = (page: Page) =>
  page.evaluate(() => {
    const probe = (window as unknown as { __transitionProbe: Probe }).__transitionProbe
    return { animations: Array.from(probe.animations.values()), started: probe.started }
  })

// Client navigations keep the window, so a probe installed now survives them.
async function collectTransitionAnimations(page: Page) {
  await page.evaluate(installProbe)
  return {
    read: async () => (await readProbe(page)).animations,
    started: async () => (await readProbe(page)).started,
  }
}

const fadeOut = { pseudo: expect.stringMatching(/^::view-transition-old\(/), name: 'page-fade-out' }
const fadeIn = { pseudo: expect.stringMatching(/^::view-transition-new\(/), name: 'page-fade-in' }

test('a page change fades through the hall and keeps the navbar still', async ({ page }) => {
  await page.goto('/')
  const animations = await collectTransitionAnimations(page)
  const strip = page.locator('[data-home-strip]:visible a').first()
  const href = (await strip.getAttribute('href'))!
  await strip.click()
  await expect(page).toHaveURL(new RegExp(`${href}$`))
  await expect
    .poll(animations.read)
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ...fadeOut, duration: 200 }),
        expect.objectContaining({ ...fadeIn, duration: 250 }),
      ]),
    )
  await page.waitForTimeout(600)
  const header = (await animations.read()).filter(({ pseudo }) => pseudo.includes('site-header'))
  expect(header).toEqual([])
})

test('a film to film change fades too', async ({ page }) => {
  await page.goto(`/film/${stalker}`)
  const similar = page.getByRole('region', { name: 'Benzer filmler' }).getByRole('link').first()
  await similar.scrollIntoViewIfNeeded()
  const animations = await collectTransitionAnimations(page)
  const href = (await similar.getAttribute('href'))!
  await similar.click()
  await expect(page).toHaveURL(new RegExp(`${href}$`))
  await expect
    .poll(animations.read)
    .toEqual(
      expect.arrayContaining([expect.objectContaining(fadeOut), expect.objectContaining(fadeIn)]),
    )
})

test('the language toggle fades the whole page across documents', async ({ page }) => {
  await page.goto(`/film/${stalker}`)
  await page.addInitScript(installProbe)
  await page.getByRole('link', { name: 'İngilizce sürüme geç' }).click()
  await expect(page).toHaveURL(new RegExp(`/en/film/${stalker}$`))
  await expect
    .poll(async () => (await readProbe(page)).animations)
    .toEqual(
      expect.arrayContaining([
        { pseudo: '::view-transition-old(root)', name: 'page-fade-out', duration: 200 },
        { pseudo: '::view-transition-new(root)', name: 'page-fade-in', duration: 250 },
      ]),
    )
})

test('the nostalgia toggle cross-fades the navbar with the page', async ({ page }) => {
  await page.goto(`/film/${stalker}`)
  const animations = await collectTransitionAnimations(page)
  await page.getByRole('button', { name: 'Nostalji' }).click()
  await expect.poll(animations.read).toEqual(
    expect.arrayContaining([
      { pseudo: '::view-transition-old(site-header)', name: 'page-fade-out', duration: 300 },
      { pseudo: '::view-transition-new(site-header)', name: 'page-fade-in', duration: 300 },
    ]),
  )
})

test('an archive filter change does not animate', async ({ page }) => {
  await page.goto('/archive')
  const animations = await collectTransitionAnimations(page)
  await page.getByRole('button', { name: /^Ülke/ }).click()
  await page.getByRole('checkbox', { name: /^Fransa/ }).check()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/country=/)
  await page.waitForTimeout(600)
  expect(await animations.read()).toEqual([])
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('a page change is instant', async ({ page }) => {
    await page.goto('/')
    const animations = await collectTransitionAnimations(page)
    const strip = page.locator('[data-home-strip]:visible a').first()
    const href = (await strip.getAttribute('href'))!
    await strip.click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await page.waitForTimeout(600)
    // A transition did run; every animation it had was instant.
    expect(await animations.started()).toBeGreaterThan(0)
    expect((await animations.read()).filter(({ duration }) => duration !== 0)).toEqual([])
  })
})

const perde = (page: Page) => page.locator('[data-perde-slot]:visible')
const wipe = (side: 'old' | 'new', name: string, duration: number) => ({
  pseudo: expect.stringMatching(new RegExp(`^::view-transition-${side}\\(`)),
  name,
  duration,
})

test('Perde films change with a wipe that follows the arrow', async ({ page }) => {
  await page.goto('/')
  const animations = await collectTransitionAnimations(page)
  await perde(page).getByRole('button', { name: 'Sonraki film' }).click()
  await expect
    .poll(animations.read)
    .toEqual(
      expect.arrayContaining([
        wipe('new', 'perde-reveal-next', 700),
        wipe('old', 'perde-cover-next', 700),
      ]),
    )
  const fades = (await animations.read()).filter(({ name }) => name.startsWith('page-fade-'))
  expect(fades).toEqual([])
  await perde(page).getByRole('button', { name: 'Önceki film' }).click()
  await expect
    .poll(animations.read)
    .toEqual(
      expect.arrayContaining([
        wipe('new', 'perde-reveal-prev', 700),
        wipe('old', 'perde-cover-prev', 700),
      ]),
    )
  await expect(perde(page).getByRole('button', { name: 'Önceki film' })).toBeFocused()
})

test('each quick Perde press gets its own wipe', async ({ page }) => {
  await page.goto('/')
  const next = perde(page).getByRole('button', { name: 'Sonraki film' })
  await next.click()
  await expect(perde(page).getByText(/^2 \/ \d+$/)).toBeVisible()
  await page.waitForTimeout(800)
  const animations = await collectTransitionAnimations(page)
  for (let press = 0; press < 3; press += 1) {
    await next.click()
    await page.waitForTimeout(150)
  }
  await expect(perde(page).getByText(/^5 \/ \d+$/)).toBeVisible()
  expect(await animations.started()).toBe(3)
  await expect(next).toBeFocused()
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('Perde films change instantly', async ({ page }) => {
    await page.goto('/')
    const animations = await collectTransitionAnimations(page)
    await perde(page).getByRole('button', { name: 'Sonraki film' }).click()
    await expect(perde(page).getByText(/^2 \/ \d+$/)).toBeVisible()
    await expect.poll(animations.started).toBeGreaterThan(0)
    await page.waitForTimeout(800)
    expect((await animations.read()).filter(({ duration }) => duration !== 0)).toEqual([])
  })
})

test('a random film opens with an iris instead of the fade', async ({ page }) => {
  await page.goto(`/film/${stalker}`)
  const animations = await collectTransitionAnimations(page)
  await page.getByRole('button', { name: 'Rastgele film' }).click()
  await expect(page).toHaveURL(/\/film\/[^/]+$/)
  await expect(page).not.toHaveURL(new RegExp(`/film/${stalker}$`))
  await expect
    .poll(animations.read)
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ...wipe('old', 'iris-close', 450) }),
        expect.objectContaining({ ...wipe('new', 'iris-open', 450) }),
      ]),
    )
  const fades = (await animations.read()).filter(({ name }) => name.startsWith('page-fade-'))
  expect(fades).toEqual([])
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('a random film opens instantly', async ({ page }) => {
    await page.goto(`/film/${stalker}`)
    const animations = await collectTransitionAnimations(page)
    await page.getByRole('button', { name: 'Rastgele film' }).click()
    await expect(page).not.toHaveURL(new RegExp(`/film/${stalker}$`))
    await expect.poll(animations.started).toBeGreaterThan(0)
    await page.waitForTimeout(600)
    expect((await animations.read()).filter(({ duration }) => duration !== 0)).toEqual([])
  })
})

// `pnpm build` deletes the duplicate __next._full.txt files. This fails if a Next.js upgrade
// starts to request them, or if any other prefetched page data is missing from out/.
test('client navigation finds all of its page data', async ({ page }) => {
  const found: string[] = []
  const missing: string[] = []
  page.on('response', (response) => {
    const { pathname } = new URL(response.url())
    if (!pathname.endsWith('.txt')) return
    if (response.ok()) found.push(pathname)
    else missing.push(`${response.status()} ${pathname}`)
  })

  await page.goto(`/film/${stalker}`)
  const person = page.locator('main a[href^="/person/"]').first()
  await person.scrollIntoViewIfNeeded()
  await person.click()
  await page.waitForURL('**/person/**')
  const film = page.locator('main a[href^="/film/"]').first()
  await film.scrollIntoViewIfNeeded()
  await film.click()
  await page.waitForURL('**/film/**')
  await page.waitForLoadState('networkidle')

  expect(found).not.toEqual([])
  expect(missing).toEqual([])
})
