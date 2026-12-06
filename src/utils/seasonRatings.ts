// Per-season and per-episode ratings, shaped for the detail page chart.
// Ratings here are 0–5 stars in half steps, as the season and episode
// editors store them.

import type { Episode, Season } from '../types'

export interface SeasonBar {
  id: string
  number: string
  /** The season's own rating, or the average of its rated episodes. */
  value: number
  averaged: boolean
}

export interface RatingRow {
  id: string
  label: string
  cells: { id: string; number: string; rating?: number; title?: string }[]
}

const rated = (eps?: Episode[]) => (eps ?? []).filter((e) => typeof e.rating === 'number' && e.rating > 0)

export function averageRating(eps?: Episode[]): number | undefined {
  const r = rated(eps)
  if (r.length === 0) return undefined
  return Math.round((r.reduce((sum, e) => sum + (e.rating ?? 0), 0) / r.length) * 10) / 10
}

/** One bar per season that has a rating of its own or rated episodes. */
export function seasonBars(seasons: Season[]): SeasonBar[] {
  const out: SeasonBar[] = []
  for (const s of seasons) {
    if (s.rating && s.rating > 0) out.push({ id: s.id, number: s.number, value: s.rating, averaged: false })
    else {
      const avg = averageRating(s.episodes)
      if (avg !== undefined) out.push({ id: s.id, number: s.number, value: avg, averaged: true })
    }
  }
  return out
}

/** Heatmap rows: one per group that has at least one rated episode. */
export function ratingRows(groups: { id: string; label: string; episodes?: Episode[] }[]): RatingRow[] {
  return groups
    .filter((g) => rated(g.episodes).length > 0)
    .map((g) => ({
      id: g.id,
      label: g.label,
      cells: (g.episodes ?? []).map((e) => ({ id: e.id, number: e.number, rating: e.rating || undefined, title: e.title })),
    }))
}

/** Colour band 1–5 for a rating; 0 when unrated. */
export function ratingBand(rating?: number): number {
  if (!rating || rating <= 0) return 0
  return Math.min(5, Math.max(1, Math.ceil(rating)))
}

/** Worth drawing: at least two rated points between bars and cells. */
export function hasChart(bars: SeasonBar[], rows: RatingRow[]): boolean {
  const cells = rows.reduce((n, r) => n + r.cells.filter((c) => c.rating).length, 0)
  return bars.length >= 2 || cells >= 2
}
