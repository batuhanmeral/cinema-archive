export const ROTATION: readonly string[] = [
  'german-expressionism',
  'surrealist-cinema',
  'soviet-montage',
  'french-poetic-realism',
  'italian-neorealism',
  'french-new-wave',
  'cinema-novo',
  'czechoslovak-new-wave',
  'japanese-new-wave',
  'new-german-cinema',
  'new-hollywood',
  'iranian-new-wave',
  'hong-kong-new-wave',
  'new-taiwan-cinema',
  'dogme-95',
  'new-turkish-cinema',
  'new-french-extremity',
  'romanian-new-wave',
]

// İstanbul'da pazartesi 00:00. Sahip isteğiyle (2026-12-04) bir hafta geri alındı, rotasyon bir hafta öne geçti.
export const ROTATION_EPOCH_MS = Date.UTC(2025, 11, 28, 21)
export const WEEK_MS = 604_800_000

export function weekIndex(nowMs: number, count = ROTATION.length): number {
  const week = Math.floor((nowMs - ROTATION_EPOCH_MS) / WEEK_MS)
  return ((week % count) + count) % count
}

export function rotationSlot(slug: string): number {
  return ROTATION.indexOf(slug)
}

// Sahip, 2026-12-06: perde bu akımda sabit kalır; null yapınca haftalık dönüş geri gelir.
export const PINNED_MOVEMENT: string | null = 'hong-kong-new-wave'

export function pinnedSlot(pinned = PINNED_MOVEMENT): number | null {
  return pinned === null ? null : rotationSlot(pinned)
}

export function slotAttr(slot: number): string {
  return `w${slot}`
}
