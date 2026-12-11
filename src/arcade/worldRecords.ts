// Touhou world records (maribelhearn.com) matched to the cells of an
// Arcade grid, so each character and difficulty shows the record next to
// your best.

import type { ArcadeGame } from '../types/arcade'

export interface WorldRecord {
  game: string
  difficulty: string
  shot: string
  score: number
  player: string
  date?: string
  video?: string
}

export const WORLD_RECORDS_URL = 'https://maribelhearn.com/wr'

/** The site's names that differ from the Touhou boards'. */
const SHOT_ALIASES: Record<string, string> = { ghostteam: 'netherworldteam' }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export function parseRecords(raw: unknown): WorldRecord[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((r): WorldRecord[] => {
    const c = (r as { category?: Record<string, unknown> })?.category
    const x = r as Record<string, unknown>
    if (!c || typeof c.game !== 'string' || typeof c.shot !== 'string' || typeof c.difficulty !== 'string' || typeof x.score !== 'number') return []
    return [{
      game: c.game,
      difficulty: c.difficulty,
      shot: c.shot,
      score: x.score,
      player: typeof x.player === 'string' ? x.player : '',
      date: typeof x.date === 'string' ? x.date : undefined,
      video: typeof x.video === 'string' && /^https?:\/\//.test(x.video) ? x.video : undefined,
    }]
  })
}

/** Whether the list has records for this game (by its abbreviation). */
export function hasRecords(records: WorldRecord[], game: ArcadeGame): boolean {
  const abbr = norm(game.abbreviation ?? '')
  return !!abbr && records.some((r) => norm(r.game) === abbr)
}

/**
 * The record for one cell. Columns and rows can be more specific than the
 * site ("Reimu Legacy" vs "Reimu", "Lunatic B" vs "Lunatic"), so a prefix
 * also counts. The best score wins when several fit.
 */
export function recordFor(records: WorldRecord[], game: ArcadeGame, character: string, difficulty: string): WorldRecord | undefined {
  const abbr = norm(game.abbreviation ?? '')
  const ch = norm(character)
  const df = norm(difficulty)
  let best: WorldRecord | undefined
  for (const r of records) {
    if (norm(r.game) !== abbr) continue
    const shot = SHOT_ALIASES[norm(r.shot)] ?? norm(r.shot)
    const d = norm(r.difficulty)
    // GFW keeps Extra as a column; the site files it as a difficulty.
    if (ch === 'extra') {
      if (d !== 'extra') continue
    } else {
      if (!(ch === shot || ch.startsWith(shot))) continue
      if (!(df === d || df.startsWith(d))) continue
    }
    if (!best || r.score > best.score) best = r
  }
  return best
}

/** Your best score per cell. */
export function bestByCell(game: ArcadeGame): Map<string, number> {
  const out = new Map<string, number>()
  for (const r of game.runs) {
    if (r.score == null || !r.character || !r.difficulty) continue
    const key = `${r.character}||${r.difficulty}`
    if (r.score > (out.get(key) ?? -1)) out.set(key, r.score)
  }
  return out
}
