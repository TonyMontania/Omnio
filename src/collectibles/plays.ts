// Board game plays: totals for the plays log and the detail view. Only
// counts what was logged; no goals, no streaks.

import type { BoardGamePlay } from '../types/collectibles'

export interface PlayStats {
  count: number
  minutes: number
  /** Day of the latest play (YYYY-MM-DD). */
  last?: string
  /** Who won most, most wins first. */
  winners: { name: string; wins: number }[]
  /** Everyone who played, most plays first. */
  players: { name: string; plays: number }[]
}

const tally = (names: string[]) => {
  const m = new Map<string, { name: string; n: number }>()
  for (const raw of names) {
    const name = raw.trim()
    if (!name) continue
    const key = name.toLowerCase()
    const cur = m.get(key)
    if (cur) cur.n++
    else m.set(key, { name, n: 1 })
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
}

export function playStats(plays: BoardGamePlay[] | undefined): PlayStats {
  const list = plays ?? []
  return {
    count: list.length,
    minutes: list.reduce((acc, p) => acc + (p.minutes && p.minutes > 0 ? p.minutes : 0), 0),
    last: list.reduce<string | undefined>((acc, p) => (!acc || p.date > acc ? p.date : acc), undefined),
    winners: tally(list.map((p) => p.winner ?? '')).map((x) => ({ name: x.name, wins: x.n })),
    players: tally(list.flatMap((p) => p.players ?? [])).map((x) => ({ name: x.name, plays: x.n })),
  }
}

/** "Ana, Leo y Sam" / "Ana; Leo" → ["Ana", "Leo", "Sam"]. */
export function parsePlayers(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of text.split(/[,;\n]+/)) {
    const name = part.trim()
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase())
      out.push(name)
    }
  }
  return out
}

/** Today in local time (YYYY-MM-DD). */
export function localToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
