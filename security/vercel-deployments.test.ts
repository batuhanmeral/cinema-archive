import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

type VercelConfig = { git?: { deploymentEnabled?: Record<string, boolean> } }

const config = JSON.parse(
  readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'),
) as VercelConfig

// Vercel matches branch names against these keys as globs; a branch with no match deploys.
function deploys(branch: string): boolean {
  const rules = Object.entries(config.git?.deploymentEnabled ?? {})
  const match = rules.find(([pattern]) => path.matchesGlob(branch, pattern))
  return match ? match[1] : true
}

describe('vercel.json deployments', () => {
  it('skips preview deployments for Dependabot branches', () => {
    expect(deploys('dependabot/npm_and_yarn/next-16.4.5')).toBe(false)
    expect(deploys('dependabot/github_actions/pnpm/action-setup-6.1.1')).toBe(false)
  })

  it('still deploys main and ordinary pull request branches', () => {
    expect(deploys('main')).toBe(true)
    expect(deploys('feat/poster-gallery')).toBe(true)
    expect(deploys('data/refresh-2026-12')).toBe(true)
  })
})
