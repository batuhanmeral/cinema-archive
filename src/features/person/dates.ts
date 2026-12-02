import type { Locale } from '@/lib/i18n/locale'

// Sabit tablo: ay adları derlemenin çalıştığı ICU sürümüne bağlı kalmaz.
const MONTHS: Record<Locale, readonly string[]> = {
  tr: [
    'Ocak',
    'Şubat',
    'Mart',
    'Nisan',
    'Mayıs',
    'Haziran',
    'Temmuz',
    'Ağustos',
    'Eylül',
    'Ekim',
    'Kasım',
    'Aralık',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
}

/** "1930-12-03" → "3 Aralık 1930"; ay ya da yıl duyarlığında yalnızca bilinen kısım yazılır. */
export function formatPartialDate(date: string, locale: Locale): string {
  const [year, month, day] = date.split('-')
  const monthName = month ? MONTHS[locale][Number(month) - 1] : undefined
  return [day ? String(Number(day)) : null, monthName, year]
    .filter((part) => part !== null && part !== undefined)
    .join(' ')
}

export function yearOf(date: string): string {
  return date.slice(0, 4)
}
