// "Continue where you left off": the next episode, chapter or page of
// something in progress, and the one-click step that marks it done.

import type { Item } from '../types'

type Unit = 'episode' | 'chapter' | 'page'
const FIELDS: Record<Unit, { done: keyof Item; total: keyof Item }> = {
  episode: { done: 'episodesWatched', total: 'totalEpisodes' },
  chapter: { done: 'chaptersRead', total: 'totalChapters' },
  page: { done: 'pagesRead', total: 'totalPages' },
}

const num = (v: unknown): number | null => {
  if (typeof v !== 'string' || !v.trim()) return null
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? null : n
}

export interface NextUnit {
  unit: Unit
  number: number
  total?: number
  /** When the next episode airs, if it hasn't yet (unix ms). */
  airsAt?: number
}

/** The next unit to watch or read, or null when there is none or it's all done. */
export function nextUnit(it: Item, now = Date.now()): NextUnit | null {
  for (const unit of ['episode', 'chapter', 'page'] as Unit[]) {
    const done = num(it[FIELDS[unit].done])
    if (done === null || done < 0) continue
    const total = num(it[FIELDS[unit].total])
    const number = done + 1
    if (total !== null && total > 0 && number > total) return null
    const next: NextUnit = { unit, number, total: total && total > 0 ? total : undefined }
    // Only absolute episode numbers (AniList) can be matched; TMDb's are per season.
    const air = it.nextAiring
    if (unit === 'episode' && air && air.season == null && air.episode === number && air.airingAt * 1000 > now) next.airsAt = air.airingAt * 1000
    return next
  }
  return null
}

/** The progress change that marks the next unit as done. */
export function markNextDone(next: NextUnit): Partial<Item> {
  return { [FIELDS[next.unit].done]: String(next.number) } as Partial<Item>
}
