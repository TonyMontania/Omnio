// Printed volumes of a manga or comic: which you own, which you're
// missing up to the last one out, and what the shelf cost.

import type { AnyItem } from '../types'
import type { PhysicalVolumes } from '../types/entities'

/** "1-3, 5" → [1, 2, 3, 5]. Ranges are capped so a typo can't make thousands. */
export function parseVolumes(text: string): number[] {
  const out = new Set<number>()
  for (const part of text.split(/[,;\s]+/)) {
    const m = part.match(/^(\d+)(?:[-–](\d+))?$/)
    if (!m) continue
    const a = Number(m[1])
    const b = m[2] ? Number(m[2]) : a
    for (let n = Math.min(a, b); n <= Math.max(a, b) && n - Math.min(a, b) < 500; n++) if (n > 0) out.add(n)
  }
  return [...out].sort((x, y) => x - y)
}

/** [1, 2, 3, 5] → "1–3, 5". */
export function formatVolumes(list: number[]): string {
  const sorted = [...new Set(list)].sort((a, b) => a - b)
  const parts: string[] = []
  for (let i = 0; i < sorted.length; i++) {
    let j = i
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++
    parts.push(j > i ? `${sorted[i]}–${sorted[j]}` : String(sorted[i]))
    i = j
  }
  return parts.join(', ')
}

/** How many volumes the series has out: the total when known, or the highest owned if past it. */
export function lastVolume(item: Pick<AnyItem, 'totalVolumes'>, owned: number[]): number {
  const total = Number(item.totalVolumes)
  return Math.max(Number.isFinite(total) && total > 0 ? total : 0, ...owned)
}

/** Volumes out but not on the shelf. */
export function missingVolumes(item: Pick<AnyItem, 'totalVolumes'>, owned: number[]): number[] {
  const have = new Set(owned)
  const out: number[] = []
  for (let n = 1; n <= lastVolume(item, owned); n++) if (!have.has(n)) out.push(n)
  return out
}

/** The number in a price as written ("$9.99", "8.500", "12,50 €"). */
export function priceNumber(price?: string): number | undefined {
  if (!price) return undefined
  let s = price.replace(/[^\d.,]/g, '')
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  else if (/\.\d{3}$/.test(s) && !/\.\d{1,2}$/.test(s)) s = s.replace(/\./g, '')
  s = s.replace(/,/g, '')
  const n = Number(s)
  return s && Number.isFinite(n) && n > 0 ? n : undefined
}

export interface VolumeShelf { item: AnyItem; owned: number[]; missing: number[]; volumes: PhysicalVolumes }

/** Series with printed volumes, those missing some first. */
export function volumeShelves(items: AnyItem[]): VolumeShelf[] {
  return items
    .filter((i) => i.physicalVolumes?.owned.length)
    .map((item) => ({ item, volumes: item.physicalVolumes!, owned: item.physicalVolumes!.owned, missing: missingVolumes(item, item.physicalVolumes!.owned) }))
    .sort((a, b) => (b.missing.length > 0 ? 1 : 0) - (a.missing.length > 0 ? 1 : 0) || a.item.title.localeCompare(b.item.title))
}

/** A total written like the price it comes from: "$12" × 4 → "$48". */
export function shelfCost(price: string | undefined, total: number): string {
  const amount = String(+total.toFixed(2))
  return price && /\d/.test(price) ? price.replace(/\d[\d.,]*/, amount) : amount
}
