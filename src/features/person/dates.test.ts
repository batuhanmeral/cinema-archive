import { describe, expect, it } from 'vitest'
import { formatPartialDate } from './dates'

describe('formatPartialDate', () => {
  it('prints a full date in Turkish', () =>
    expect(formatPartialDate('1930-12-03', 'tr')).toBe('3 Aralık 1930'))
  it('prints a full date in English', () =>
    expect(formatPartialDate('1930-12-03', 'en')).toBe('3 December 1930'))
  it('prints only the month and year at month precision', () => {
    expect(formatPartialDate('1930-12', 'tr')).toBe('Aralık 1930')
    expect(formatPartialDate('1930-12', 'en')).toBe('December 1930')
  })
  it('prints only the year at year precision', () => {
    expect(formatPartialDate('1930', 'tr')).toBe('1930')
    expect(formatPartialDate('1930', 'en')).toBe('1930')
  })
  it('names every Turkish month', () => {
    const months = Array.from({ length: 12 }, (_, i) =>
      formatPartialDate(`2000-${String(i + 1).padStart(2, '0')}`, 'tr'),
    )
    expect(months).toEqual([
      'Ocak 2000',
      'Şubat 2000',
      'Mart 2000',
      'Nisan 2000',
      'Mayıs 2000',
      'Haziran 2000',
      'Temmuz 2000',
      'Ağustos 2000',
      'Eylül 2000',
      'Ekim 2000',
      'Kasım 2000',
      'Aralık 2000',
    ])
  })
  it('drops the leading zero of the day', () =>
    expect(formatPartialDate('2022-09-03', 'tr')).toBe('3 Eylül 2022'))
})
