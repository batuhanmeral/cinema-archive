import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ROTATION, ROTATION_EPOCH_MS, WEEK_MS, rotationSlot, slotAttr, weekIndex } from './rotation'

describe('weekly rotation', () => {
  it('includes each of the 18 movements regardless of data order', () => {
    const movements = JSON.parse(readFileSync('data/movements.json', 'utf8')) as { slug: string }[]
    expect([...ROTATION].sort()).toEqual(movements.map((movement) => movement.slug).sort())
    expect(new Set(ROTATION).size).toBe(18)
    expect(rotationSlot('french-new-wave')).toBe(5)
    expect(rotationSlot('unknown')).toBe(-1)
    expect(slotAttr(5)).toBe('w5')
  })
  it.each([
    [Date.UTC(2025, 11, 28, 21), 0],
    [Date.UTC(2025, 11, 28, 20, 59), 17],
    [Date.UTC(2026, 0, 4, 21), 1],
    [Date.parse('2026-01-04T13:30:00-08:00'), 1],
  ])('selects the Istanbul week at %s', (now, expected) => {
    expect(weekIndex(now)).toBe(expected)
  })
  // Sahip isteği (2026-12-04): rotasyon bir hafta öne alındı.
  it('shows Hong Kong New Wave in the Istanbul week of 30 November 2026, then New Taiwan Cinema', () => {
    expect(ROTATION[weekIndex(Date.UTC(2026, 11, 4, 17))]).toBe('hong-kong-new-wave')
    expect(ROTATION[weekIndex(Date.UTC(2026, 11, 6, 21))]).toBe('new-taiwan-cinema')
  })
  it('wraps both sides of the epoch', () => {
    expect(weekIndex(ROTATION_EPOCH_MS + 18 * WEEK_MS)).toBe(0)
    expect(weekIndex(ROTATION_EPOCH_MS - 1)).toBe(17)
  })
})
