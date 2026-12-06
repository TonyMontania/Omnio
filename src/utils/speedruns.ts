// Personal bests from speedrun.com: fetched by username (desktop only),
// grouped by game so the editor can offer the one matching the item.

import type { SpeedrunRecord } from '../types/entities'
import { rankConsoleGames } from './achievementSync'

export interface SpeedrunPb extends SpeedrunRecord {
  gameId: string
  game: string
}

export interface SpeedrunGame {
  id: string
  name: string
  runs: SpeedrunRecord[]
}

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string }

/** Every personal best of a speedrun.com user. Throws 'no-user' or the service's error. */
export async function fetchPersonalBests(user: string): Promise<SpeedrunPb[]> {
  const r = await window.ipcRenderer.invoke('speedrun:pbs', user.trim()) as Envelope<{ runs: SpeedrunPb[] }>
  if (!r?.ok) throw new Error(r && 'error' in r ? r.error : 'not available')
  return r.data.runs.filter((x) => x.id && x.gameId && typeof x.seconds === 'number')
}

/** Groups runs by game; the game closest to `title` comes first. */
export function groupByGame(runs: SpeedrunPb[], title: string): SpeedrunGame[] {
  const games = new Map<string, SpeedrunGame>()
  for (const { gameId, game, ...run } of runs) {
    const g = games.get(gameId) ?? { id: gameId, name: game || gameId, runs: [] }
    g.runs.push(clean(run))
    games.set(gameId, g)
  }
  const ranked = rankConsoleGames([...games.values()], title)
  return ranked.map((g) => games.get(g.id)!)
}

function clean(run: SpeedrunRecord): SpeedrunRecord {
  const out: SpeedrunRecord = { id: run.id, category: run.category, seconds: run.seconds }
  if (run.place != null) out.place = run.place
  if (run.date) out.date = run.date
  if (run.url) out.url = run.url
  return out
}

/** Adds new runs and refreshes the ones already there, keeping the list's order. */
export function mergeRuns(current: SpeedrunRecord[], incoming: SpeedrunRecord[]): SpeedrunRecord[] {
  const byId = new Map(incoming.map((r) => [r.id, r]))
  // A newer PB in the same category replaces the old run.
  const byCategory = new Map(incoming.map((r) => [r.category, r]))
  const kept = current.map((r) => byId.get(r.id) ?? byCategory.get(r.category) ?? r)
  const seen = new Set(kept.map((r) => r.id))
  return [...kept, ...incoming.filter((r) => !seen.has(r.id))]
}

/** 83.5 → "1:23.500", 4000 → "1:06:40". */
export function formatRunTime(seconds: number): string {
  const ms = Math.round((seconds % 1) * 1000)
  const whole = Math.floor(seconds)
  const h = Math.floor(whole / 3600)
  const m = Math.floor((whole % 3600) / 60)
  const s = whole % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  const base = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
  return ms > 0 ? `${base}.${String(ms).padStart(3, '0')}` : base
}
