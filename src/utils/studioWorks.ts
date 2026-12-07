// Other anime in the library by the same studio, and how the studios
// rate on average. Ratings are the stored 0–5 values.

import type { Item } from '../types'

export interface StudioWorks {
  studio: string
  /** The other library entries by this studio, newest first. */
  others: Item[]
  /** Average rating across every rated entry by the studio, this one included. */
  average: number | null
  rated: number
}

const key = (s: string) => s.trim().toLowerCase()
const sortKey = (i: Item) => i.airedFrom || i.seasonYear || i.releaseYear || ''

export function averageOf(list: Item[]): { average: number | null; rated: number } {
  const ratings = list.map((i) => i.rating).filter((r): r is number => typeof r === 'number' && r > 0)
  if (ratings.length === 0) return { average: null, rated: 0 }
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length
  return { average: Math.round(avg * 100) / 100, rated: ratings.length }
}

export function studioWorks(item: Item, items: Item[]): StudioWorks[] {
  const out: StudioWorks[] = []
  const seen = new Set<string>()
  for (const studio of item.studios ?? []) {
    const k = key(studio)
    if (!k || seen.has(k)) continue
    seen.add(k)
    const all = items.filter((i) => (i.studios ?? []).some((s) => key(s) === k))
    const others = all.filter((i) => i.id !== item.id).sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
    if (others.length === 0) continue
    out.push({ studio, others, ...averageOf(all.some((i) => i.id === item.id) ? all : [...all, item]) })
  }
  return out
}

export interface StudioStat { name: string; count: number; average: number | null }

/** Studios by how many entries they have, each with its average rating. */
export function studioStats(list: Item[], limit = 5): StudioStat[] {
  const groups = new Map<string, { name: string; items: Item[] }>()
  for (const i of list) {
    for (const s of i.studios ?? []) {
      const k = key(s)
      if (!k) continue
      const g = groups.get(k) ?? { name: s, items: [] }
      if (!g.items.includes(i)) g.items.push(i)
      groups.set(k, g)
    }
  }
  return Array.from(groups.values(), (g) => ({ name: g.name, count: g.items.length, average: averageOf(g.items).average }))
    .sort((a, b) => b.count - a.count || (b.average ?? 0) - (a.average ?? 0))
    .slice(0, limit)
}

/** Best-rated studios, only counting those with at least `minRated` rated entries. */
export function bestRatedStudios(list: Item[], minRated = 2, limit = 5): StudioStat[] {
  return studioStats(list, Infinity)
    .map((s) => ({ ...s, rated: averageOf(list.filter((i) => (i.studios ?? []).some((x) => key(x) === key(s.name)))).rated }))
    .filter((s) => s.average !== null && s.rated >= minRated)
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0) || b.count - a.count)
    .slice(0, limit)
    .map(({ name, count, average }) => ({ name, count, average }))
}
