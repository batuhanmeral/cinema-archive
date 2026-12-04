import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

type Rule = { id: string; action: string; reason: string }

function readRules(file: string): Rule[] {
  return readFileSync(path.join(__dirname, file), 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '' && !line.startsWith('#'))
    .map((line) => {
      const [id = '', action = '', reason = ''] = line.split('\t')
      return { id, action, reason }
    })
}

const pr = readRules('zap-rules.tsv')
const production = readRules('zap-production-rules.tsv')
// Vercel üretimde her yanıta Access-Control-Allow-Origin: * ekliyor; yalnızca bu kural gevşer.
const RELAXED = '10098'

describe('ZAP rules', () => {
  it('relaxes only 10098 to WARN in the production scan and keeps it FAIL on PRs', () => {
    expect(pr.find(({ id }) => id === RELAXED)?.action).toBe('FAIL')
    expect(production.find(({ id }) => id === RELAXED)?.action).toBe('WARN')
    const others = (rules: Rule[]) =>
      rules.filter(({ id }) => id !== RELAXED).map(({ id, action }) => `${id} ${action}`)
    expect(others(production)).toEqual(others(pr))
  })

  it('gives a reason for every rule that does not fail the scan', () => {
    for (const { id, action, reason } of [...pr, ...production]) {
      if (action !== 'FAIL') expect(reason.length, id).toBeGreaterThan(20)
    }
  })
})
