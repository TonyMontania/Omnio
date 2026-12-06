// What the "Waiting for release" and "Game deals" widgets list.

import type { Item } from '../types'
import { getUniversalStatusValue, statusTone } from '../utils/statusUniversal'

const MAX_TITLES = 12

export const planned = (it: Item) => statusTone(getUniversalStatusValue(it)) === 'planned'

/** When a title comes out, and how precisely that's known. */
export function releaseOf(it: Item): { at: Date; precision: 'day' | 'month' | 'year' } | null {
  const s = it.releaseDate || it.airedFrom
  const m = s ? /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(s) : null
  if (m) {
    const y = Number(m[1]), mo = m[2] ? Number(m[2]) - 1 : 0, d = m[3] ? Number(m[3]) : 1
    return { at: new Date(y, mo, d), precision: m[3] ? 'day' : m[2] ? 'month' : 'year' }
  }
  const year = (it.releaseYear ?? '').trim()
  return /^\d{4}$/.test(year) ? { at: new Date(Number(year), 0, 1), precision: 'year' } : null
}

/** Planned titles that aren't out yet, soonest first. */
export function waitingForRelease(items: Item[], now = new Date()): { item: Item; at: Date; precision: 'day' | 'month' | 'year' }[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const out: { item: Item; at: Date; precision: 'day' | 'month' | 'year' }[] = []
  for (const it of items) {
    if (!planned(it)) continue
    const r = releaseOf(it)
    if (!r) continue
    // A year or month alone counts as "not out" until that period is over.
    const end = r.precision === 'day' ? r.at
      : r.precision === 'month' ? new Date(r.at.getFullYear(), r.at.getMonth() + 1, 0)
      : new Date(r.at.getFullYear(), 11, 31)
    if (end < today) continue
    out.push({ item: it, ...r })
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime() || a.item.title.localeCompare(b.item.title))
}

/** Games on the list that aren't marked as owned, newest additions first. */
/** Wishlist games first, then backlog games you don't own yet. */
export function dealCandidates(items: Item[]): Item[] {
  const games = items.filter((it) => it.categoryId === 'videojuegos')
  const newest = (a: Item, b: Item) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
  const wished = games.filter((it) => it.wishlist).sort(newest)
  const backlog = games.filter((it) => !it.wishlist && planned(it) && !it.ownership).sort(newest)
  return [...wished, ...backlog].slice(0, Math.max(MAX_TITLES, wished.length))
}
